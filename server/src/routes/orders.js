import express from "express";
import { v4 as uuidv4 } from "uuid";
import multer from "multer";
import path from "path";
import fs from "fs";
import { getDb } from "../db/database.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { orderSchema } from "../utils/validators.js";
import { createVpsOrder } from "../services/provider.js";
import { validateDnsTarget, validateSubdomainLabel } from "../services/cloudflare.js";

export const orderRouter = express.Router();

const uploadDir = path.resolve("uploads/payment-proofs");
fs.mkdirSync(uploadDir, { recursive: true });
const proofUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024, files: 1 }
});

function imageExtension(buffer) {
  if (buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "png";
  if (buffer.subarray(0, 3).equals(Buffer.from([255, 216, 255]))) return "jpg";
  if (buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

orderRouter.get("/:id/payment-proof", requireAuth, async (req, res) => {
  const db = await getDb();
  const order = await db.get("SELECT user_id, payment_proof_path FROM orders WHERE id = ?", [req.params.id]);
  if (!order?.payment_proof_path || (order.user_id !== req.user.id && req.user.role !== "admin")) {
    return res.status(404).json({ message: "Bukti pembayaran tidak ditemukan" });
  }
  res.setHeader("Cache-Control", "no-store");
  res.download(path.join(uploadDir, path.basename(order.payment_proof_path)));
});

orderRouter.post("/", requireAuth, validate(orderSchema), async (req, res) => {
  const db = await getDb();
  const product = await db.get("SELECT * FROM products WHERE id = ? AND status = 'active'", [req.body.product_id]);
  if (!product) return res.status(404).json({ message: "Produk tidak ditemukan" });
  if (product.stock <= 0) return res.status(400).json({ message: "Stok habis" });

  let subdomain = null;
  let dnsTarget = null;
  if (product.product_type === "subdomain") {
    subdomain = validateSubdomainLabel(req.body.subdomain_name, product.location);
    if (!subdomain.valid) return res.status(400).json({ message: subdomain.message });
    dnsTarget = validateDnsTarget(req.body.subdomain_dns_type, req.body.subdomain_target);
    if (!dnsTarget.valid) return res.status(400).json({ message: dnsTarget.message });
    const used = await db.get(
      `SELECT id FROM orders
       WHERE subdomain_fqdn = ?
       AND status NOT IN ('cancelled', 'expired', 'failed', 'refund')
       LIMIT 1`,
      [subdomain.fqdn]
    );
    if (used) return res.status(409).json({ message: "Subdomain sudah digunakan" });
  }

  if (!["panel", "subdomain"].includes(product.product_type)) {
    const os = await db.get("SELECT * FROM operating_systems WHERE name = ?", [req.body.operating_system]);
    if (!os || !os.is_available) return res.status(400).json({ message: "Sistem operasi tidak tersedia" });
  }

  const billingOptions = String(product.billing_options || "1 bulan, 2 bulan, 3 bulan, 6 bulan, 12 bulan")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  if (!billingOptions.includes(req.body.billing_duration)) {
    return res.status(400).json({ message: "Durasi langganan tidak tersedia untuk produk ini" });
  }

  const months = Number(req.body.billing_duration.replace(/\D/g, "")) || 1;
  const price = product.price * months;
  const invoice = `INV-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${uuidv4().slice(0, 8).toUpperCase()}`;

  await db.run("BEGIN TRANSACTION");
  try {
    const result = await db.run(
      `INSERT INTO orders (user_id, product_id, invoice_code, price, status, operating_system, server_location, billing_duration, subdomain_label, subdomain_fqdn, subdomain_dns_type, subdomain_target, subdomain_proxied)
       VALUES (?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        product.id,
        invoice,
        price,
        product.product_type === "panel" ? "Pterodactyl Panel" : product.product_type === "subdomain" ? "Cloudflare DNS" : req.body.operating_system,
        product.product_type === "panel" ? "Panel Otomatis" : product.product_type === "subdomain" ? subdomain.zoneName : req.body.server_location,
        req.body.billing_duration,
        subdomain?.label || null,
        subdomain?.fqdn || null,
        dnsTarget?.type || null,
        dnsTarget?.target || null,
        product.product_type === "subdomain" ? (req.body.subdomain_proxied ? 1 : 0) : null
      ]
    );
    await db.run("UPDATE products SET stock = stock - 1 WHERE id = ?", [product.id]);
    await db.run("COMMIT");

    const order = await db.get("SELECT * FROM orders WHERE id = ?", [result.lastID]);
    await createVpsOrder(order);
    res.status(201).json({ message: "Produk berhasil dipesan", order });
  } catch (error) {
    await db.run("ROLLBACK");
    throw error;
  }
});

orderRouter.get("/my", requireAuth, async (req, res) => {
  const db = await getDb();
  const orders = await db.all(
    `SELECT orders.*, products.name as product_name, products.product_type, products.processor_type, products.cpu, products.ram, products.storage, products.bandwidth
     FROM orders JOIN products ON products.id = orders.product_id
     WHERE orders.user_id = ? ORDER BY orders.created_at DESC`,
    [req.user.id]
  );
  res.json({ orders });
});

orderRouter.post("/:id/payment-proof", requireAuth, proofUpload.single("proof"), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: "Upload bukti transfer terlebih dahulu" });

  const db = await getDb();
  const order = await db.get("SELECT * FROM orders WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
  if (!order) return res.status(404).json({ message: "Pesanan tidak ditemukan" });
  if (!["pending", "paid"].includes(order.status)) return res.status(400).json({ message: "Bukti hanya bisa diupload untuk pesanan pending" });

  const extension = imageExtension(req.file.buffer);
  if (!extension) return res.status(400).json({ message: "Unggah berkas PNG, JPEG, atau WebP." });
  const publicPath = uuidv4() + "." + extension;
  const proofPath = path.join(uploadDir, publicPath);
  await fs.promises.writeFile(proofPath, req.file.buffer, { flag: "wx" });
  let update;
  try {
    update = await db.run(
      "UPDATE orders SET payment_proof_path = ?, payment_uploaded_at = CURRENT_TIMESTAMP, status = 'processing', chat_enabled = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND status IN ('pending', 'paid')",
      [publicPath, order.id]
    );
  } catch (error) {
    await fs.promises.unlink(proofPath);
    throw error;
  }
  if (!update.changes) {
    await fs.promises.unlink(proofPath);
    return res.status(409).json({ message: "Status pesanan telah berubah." });
  }
  await db.run(
    "INSERT INTO order_messages (order_id, sender_id, sender_role, message) VALUES (?, ?, 'user', ?)",
    [order.id, req.user.id, "Saya sudah upload bukti pembayaran. Mohon dicek admin."]
  );

  res.json({ message: "Bukti pembayaran diterima dan menunggu pemeriksaan admin." });
});

orderRouter.get("/:id/messages", requireAuth, async (req, res) => {
  const db = await getDb();
  const order = await db.get("SELECT * FROM orders WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
  if (!order) return res.status(404).json({ message: "Pesanan tidak ditemukan" });
  if (!order.chat_enabled) return res.status(403).json({ message: "Chat dibuka setelah bukti pembayaran diupload" });

  const messages = await db.all("SELECT * FROM order_messages WHERE order_id = ? ORDER BY created_at ASC", [order.id]);
  res.json({ messages });
});

orderRouter.post("/:id/messages", requireAuth, async (req, res) => {
  const message = String(req.body.message || "").trim();
  if (!message) return res.status(400).json({ message: "Pesan tidak boleh kosong" });
  if (message.length > 800) return res.status(400).json({ message: "Pesan terlalu panjang" });

  const db = await getDb();
  const order = await db.get("SELECT * FROM orders WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
  if (!order) return res.status(404).json({ message: "Pesanan tidak ditemukan" });
  if (!order.chat_enabled) return res.status(403).json({ message: "Chat dibuka setelah bukti pembayaran diupload" });

  const result = await db.run(
    "INSERT INTO order_messages (order_id, sender_id, sender_role, message) VALUES (?, ?, 'user', ?)",
    [order.id, req.user.id, message]
  );
  res.status(201).json({ message: "Pesan terkirim", chat: await db.get("SELECT * FROM order_messages WHERE id = ?", [result.lastID]) });
});

orderRouter.delete("/:id/messages/:messageId", requireAuth, async (req, res) => {
  const db = await getDb();
  const order = await db.get("SELECT * FROM orders WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
  if (!order) return res.status(404).json({ message: "Pesanan tidak ditemukan" });
  if (!order.chat_enabled) return res.status(403).json({ message: "Chat dibuka setelah bukti pembayaran diupload" });

  const message = await db.get(
    "SELECT * FROM order_messages WHERE id = ? AND order_id = ?",
    [req.params.messageId, order.id]
  );
  if (!message) return res.status(404).json({ message: "Pesan tidak ditemukan" });
  if (message.sender_id !== req.user.id || message.sender_role !== "user") {
    return res.status(403).json({ message: "Anda hanya bisa menghapus pesan sendiri" });
  }

  await db.run("DELETE FROM order_messages WHERE id = ?", [message.id]);
  res.json({ message: "Pesan berhasil dihapus" });
});
