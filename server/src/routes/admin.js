import express from "express";
import fs from "fs";
import path from "path";
import { getDb } from "../db/database.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { osSchema, productSchema } from "../utils/validators.js";
import { provisionOrderIfNeeded } from "../services/provider.js";
import { deleteCloudflareDnsRecord } from "../services/cloudflare.js";

export const adminRouter = express.Router();

adminRouter.use(requireAuth, requireAdmin);

async function logAdmin(adminId, action) {
  const db = await getDb();
  await db.run("INSERT INTO admin_logs (admin_id, action) VALUES (?, ?)", [adminId, action]);
}

function productTypeFromProcessor(processorType) {
  if (processorType === "Pterodactyl Panel") return "panel";
  if (processorType === "Subdomain Cloudflare") return "subdomain";
  if (String(processorType || "").startsWith("Database")) return "database";
  return "vps";
}

const editableOrderStatuses = ["pending", "paid", "processing", "active", "success", "refund", "expired", "cancelled", "failed"];
const deletableOrderStatuses = ["success", "refund", "expired", "cancelled", "failed"];

adminRouter.get("/dashboard", async (_req, res) => {
  const db = await getDb();
  const stats = {
    totalProducts: (await db.get("SELECT COUNT(*) as total FROM products")).total,
    totalOrders: (await db.get("SELECT COUNT(*) as total FROM orders")).total,
    pendingOrders: (await db.get("SELECT COUNT(*) as total FROM orders WHERE status = 'pending'")).total,
    activeOrders: (await db.get("SELECT COUNT(*) as total FROM orders WHERE status = 'active'")).total,
    totalUsers: (await db.get("SELECT COUNT(*) as total FROM users WHERE role = 'user'")).total,
    totalViews: (await db.get("SELECT COALESCE(SUM(view_count), 0) as total FROM products")).total
  };
  const processorBreakdown = await db.all(
    `SELECT processor_type as label, COUNT(*) as total, COALESCE(SUM(stock), 0) as stock
     FROM products GROUP BY processor_type ORDER BY processor_type`
  );
  const tierBreakdown = await db.all(
    `SELECT
       CASE
        WHEN name LIKE '%512MB%' THEN '512 MB'
        WHEN name LIKE '%1GB%' THEN '1 GB'
        WHEN name LIKE '%2GB%' THEN '2 GB'
        WHEN name LIKE '%4GB%' THEN '4 GB'
        WHEN name LIKE '%8GB%' THEN '8 GB'
        ELSE 'High Memory'
       END as label,
       COUNT(*) as total,
       COALESCE(SUM(stock), 0) as stock
     FROM products WHERE status = 'active' GROUP BY label ORDER BY label`
  );
  const topViewedProducts = await db.all(
    `SELECT id, name, processor_type, location, price, stock, view_count
     FROM products ORDER BY view_count DESC, id ASC LIMIT 6`
  );
  const ordersTrend = await db.all(
    `WITH RECURSIVE dates(day, step) AS (
       SELECT date('now', '-6 day'), 0
       UNION ALL
       SELECT date(day, '+1 day'), step + 1 FROM dates WHERE step < 6
     )
     SELECT dates.day as label, COUNT(orders.id) as total
     FROM dates
     LEFT JOIN orders ON date(orders.created_at) = dates.day
     GROUP BY dates.day
     ORDER BY dates.day`
  );
  const recentOrders = await db.all(
    `SELECT orders.*, users.email, products.name as product_name
     FROM orders
     LEFT JOIN users ON users.id = orders.user_id
     LEFT JOIN products ON products.id = orders.product_id
     ORDER BY orders.created_at DESC LIMIT 8`
  );
  res.json({ stats, recentOrders, processorBreakdown, tierBreakdown, topViewedProducts, ordersTrend });
});

adminRouter.get("/users", async (_req, res) => {
  const db = await getDb();
  const users = await db.all(
    "SELECT id, username, email, telegram_id, telegram_photo_url, role, status, created_at FROM users ORDER BY created_at DESC"
  );
  res.json({ users });
});

adminRouter.put("/users/:id", async (req, res) => {
  const db = await getDb();
  const u = {
    username: String(req.body.username || "").trim(),
    email: String(req.body.email || "").trim().toLowerCase(),
    role: String(req.body.role || "user"),
    status: String(req.body.status || "active"),
    password: String(req.body.password || "")
  };
  if (u.username.length < 2) return res.status(400).json({ message: "Username minimal 2 karakter" });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(u.email)) return res.status(400).json({ message: "Format email tidak valid" });
  if (!["user", "admin"].includes(u.role)) return res.status(400).json({ message: "Role tidak valid" });
  if (!["active", "frozen"].includes(u.status)) return res.status(400).json({ message: "Status user tidak valid" });
  if (u.password && u.password.length < 6) return res.status(400).json({ message: "Password minimal 6 karakter" });

  const existing = await db.get("SELECT id FROM users WHERE id = ?", [req.params.id]);
  if (!existing) return res.status(404).json({ message: "User tidak ditemukan" });

  const duplicate = await db.get("SELECT id FROM users WHERE email = ? AND id != ?", [u.email, req.params.id]);
  if (duplicate) return res.status(409).json({ message: "Email sudah dipakai user lain" });

  if (u.password) {
    const bcrypt = await import("bcryptjs");
    const hash = await bcrypt.default.hash(u.password, 12);
    await db.run(
      "UPDATE users SET username=?, email=?, role=?, status=?, password_hash=? WHERE id=?",
      [u.username, u.email, u.role, u.status, hash, req.params.id]
    );
  } else {
    await db.run(
      "UPDATE users SET username=?, email=?, role=?, status=? WHERE id=?",
      [u.username, u.email, u.role, u.status, req.params.id]
    );
  }
  await logAdmin(req.user.id, `Mengubah user ${u.email}`);
  const updated = await db.get(
    "SELECT id, username, email, telegram_id, telegram_photo_url, role, status, created_at FROM users WHERE id = ?",
    [req.params.id]
  );
  res.json({ message: "User berhasil diperbarui", user: updated });
});

adminRouter.delete("/users/:id", async (req, res) => {
  const db = await getDb();
  const userId = Number(req.params.id);
  if (userId === req.user.id) return res.status(400).json({ message: "Admin tidak bisa menghapus akun sendiri" });

  const user = await db.get("SELECT id, email FROM users WHERE id = ?", [userId]);
  if (!user) return res.status(404).json({ message: "User tidak ditemukan" });

  await db.run("BEGIN TRANSACTION");
  try {
    await db.run("DELETE FROM order_messages WHERE sender_id = ?", [userId]);
    await db.run("DELETE FROM orders WHERE user_id = ?", [userId]);
    await db.run("DELETE FROM admin_logs WHERE admin_id = ?", [userId]);
    await db.run("DELETE FROM users WHERE id = ?", [userId]);
    await db.run("COMMIT");
  } catch (error) {
    await db.run("ROLLBACK");
    throw error;
  }
  await logAdmin(req.user.id, `Menghapus user #${req.params.id}`);
  res.json({ message: `User ${user.email} berhasil dihapus` });
});

adminRouter.get("/products", async (_req, res) => {
  const db = await getDb();
  res.json({ products: await db.all("SELECT * FROM products ORDER BY id ASC") });
});

adminRouter.post("/products", validate(productSchema), async (req, res) => {
  const db = await getDb();
  const p = req.body;
  const result = await db.run(
    "INSERT INTO products (product_type, name, processor_type, description, cpu, ram, storage, bandwidth, location, billing_options, price, stock, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [productTypeFromProcessor(p.processor_type), p.name, p.processor_type, p.description, p.cpu, p.ram, p.storage, p.bandwidth, p.location, p.billing_options, p.price, p.stock, p.status]
  );
  await logAdmin(req.user.id, `Menambah produk ${p.name}`);
  res.status(201).json({ message: "Produk berhasil ditambahkan", product: await db.get("SELECT * FROM products WHERE id = ?", [result.lastID]) });
});

adminRouter.put("/products/:id", validate(productSchema), async (req, res) => {
  const db = await getDb();
  const p = req.body;
  await db.run(
    "UPDATE products SET product_type=?, name=?, processor_type=?, description=?, cpu=?, ram=?, storage=?, bandwidth=?, location=?, billing_options=?, price=?, stock=?, status=? WHERE id=?",
    [productTypeFromProcessor(p.processor_type), p.name, p.processor_type, p.description, p.cpu, p.ram, p.storage, p.bandwidth, p.location, p.billing_options, p.price, p.stock, p.status, req.params.id]
  );
  await logAdmin(req.user.id, `Mengubah produk ${p.name}`);
  res.json({ message: "Produk berhasil diperbarui", product: await db.get("SELECT * FROM products WHERE id = ?", [req.params.id]) });
});

adminRouter.delete("/products/:id", async (req, res) => {
  const db = await getDb();
  await db.run("DELETE FROM products WHERE id = ?", [req.params.id]);
  await logAdmin(req.user.id, `Menghapus produk #${req.params.id}`);
  res.json({ message: "Produk berhasil dihapus" });
});

adminRouter.get("/operating-systems", async (_req, res) => {
  const db = await getDb();
  res.json({ operatingSystems: await db.all("SELECT * FROM operating_systems ORDER BY id ASC") });
});

adminRouter.post("/operating-systems", validate(osSchema), async (req, res) => {
  const db = await getDb();
  const os = req.body;
  const result = await db.run(
    "INSERT INTO operating_systems (name, version, recommended, status_text, is_available) VALUES (?, ?, ?, ?, ?)",
    [os.name, os.version, os.recommended, os.status_text, os.is_available ? 1 : 0]
  );
  await logAdmin(req.user.id, `Menambah OS ${os.name}`);
  res.status(201).json({ message: "OS berhasil ditambahkan", operatingSystem: await db.get("SELECT * FROM operating_systems WHERE id = ?", [result.lastID]) });
});

adminRouter.put("/operating-systems/:id", validate(osSchema), async (req, res) => {
  const db = await getDb();
  const os = req.body;
  await db.run(
    "UPDATE operating_systems SET name=?, version=?, recommended=?, status_text=?, is_available=? WHERE id=?",
    [os.name, os.version, os.recommended, os.status_text, os.is_available ? 1 : 0, req.params.id]
  );
  await logAdmin(req.user.id, `Mengubah OS ${os.name}`);
  res.json({ message: "OS berhasil diperbarui", operatingSystem: await db.get("SELECT * FROM operating_systems WHERE id = ?", [req.params.id]) });
});

adminRouter.delete("/operating-systems/:id", async (req, res) => {
  const db = await getDb();
  await db.run("DELETE FROM operating_systems WHERE id = ?", [req.params.id]);
  await logAdmin(req.user.id, `Menghapus OS #${req.params.id}`);
  res.json({ message: "OS berhasil dihapus" });
});

adminRouter.get("/orders", async (_req, res) => {
  const db = await getDb();
  const orders = await db.all(
    `SELECT orders.*, users.email, products.name as product_name, products.product_type, products.processor_type
     FROM orders
     LEFT JOIN users ON users.id = orders.user_id
     LEFT JOIN products ON products.id = orders.product_id
     ORDER BY orders.created_at DESC`
  );
  res.json({ orders });
});

adminRouter.delete("/orders/:id", async (req, res) => {
  const db = await getDb();
  const order = await db.get("SELECT id, invoice_code, status, payment_proof_path, cloudflare_record_id FROM orders WHERE id = ?", [req.params.id]);
  if (!order) return res.status(404).json({ message: "Pesanan tidak ditemukan" });
  if (!deletableOrderStatuses.includes(order.status)) {
    return res.status(409).json({
      message: "Order hanya bisa dihapus jika statusnya Sukses, Refund, Cancelled, Expired, atau Gagal"
    });
  }

  await db.run("BEGIN TRANSACTION");
  try {
    await db.run("DELETE FROM order_messages WHERE order_id = ?", [order.id]);
    await db.run("DELETE FROM orders WHERE id = ?", [order.id]);
    await db.run("COMMIT");
  } catch (error) {
    await db.run("ROLLBACK");
    throw error;
  }

  if (order.payment_proof_path) {
    const proofPath = path.resolve("uploads/payment-proofs", path.basename(order.payment_proof_path));
    fs.promises.unlink(proofPath).catch((error) => {
      if (error.code !== "ENOENT") console.error("Gagal menghapus bukti pembayaran:", error.message);
    });
  }
  if (order.cloudflare_record_id) {
    deleteCloudflareDnsRecord(order.cloudflare_record_id, order.server_location).catch((error) => {
      console.error("Gagal menghapus record Cloudflare:", error.message);
    });
  }

  await logAdmin(req.user.id, `Menghapus order ${order.invoice_code}`);
  res.json({ message: `Order ${order.invoice_code} berhasil dihapus` });
});

adminRouter.put("/orders/:id/status", async (req, res) => {
  if (!editableOrderStatuses.includes(req.body.status)) return res.status(400).json({ message: "Status tidak valid" });

  const db = await getDb();
  const orderProduct = await db.get(
    `SELECT orders.*, products.product_type
     FROM orders JOIN products ON products.id = orders.product_id
     WHERE orders.id = ?`,
    [req.params.id]
  );
  if (!orderProduct) return res.status(404).json({ message: "Pesanan tidak ditemukan" });
  const shouldOpenChat = ["paid", "processing", "active", "success", "refund"].includes(req.body.status) ? 1 : 0;
  const shouldProvision = orderProduct.product_type === "subdomain"
    ? ["active", "success"].includes(req.body.status)
    : ["paid", "processing", "active", "success"].includes(req.body.status);

  if (orderProduct.product_type === "subdomain" && ["active", "success"].includes(req.body.status)) {
    try {
      await provisionOrderIfNeeded(req.params.id);
    } catch (error) {
      await db.run(
        "INSERT INTO order_messages (order_id, sender_id, sender_role, message) VALUES (?, ?, 'admin', ?)",
        [req.params.id, req.user.id, `Generate subdomain Cloudflare gagal: ${error.message}`]
      );
      return res.status(502).json({ message: `Generate subdomain Cloudflare gagal: ${error.message}` });
    }
  }

  if (orderProduct.product_type === "subdomain" && req.body.status === "expired" && orderProduct.cloudflare_record_id) {
    try {
      const deleteResult = await deleteCloudflareDnsRecord(orderProduct.cloudflare_record_id, orderProduct.server_location);
      await db.run(
        "UPDATE orders SET cloudflare_record_id = NULL, vps_ip = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        [req.params.id]
      );
      await db.run(
        "INSERT INTO order_messages (order_id, sender_id, sender_role, message) VALUES (?, ?, 'admin', ?)",
        [
          req.params.id,
          req.user.id,
          deleteResult.missing
            ? `Subdomain berakhir. Record Cloudflare sudah tidak ada, data lokal dibersihkan: ${orderProduct.subdomain_fqdn}`
            : `Subdomain berakhir dan record Cloudflare berhasil dihapus: ${orderProduct.subdomain_fqdn}`
        ]
      );
    } catch (error) {
      await db.run(
        "INSERT INTO order_messages (order_id, sender_id, sender_role, message) VALUES (?, ?, 'admin', ?)",
        [req.params.id, req.user.id, `Hapus subdomain Cloudflare gagal: ${error.message}`]
      );
      return res.status(502).json({ message: `Hapus subdomain Cloudflare gagal: ${error.message}` });
    }
  }

  await db.run(
    "UPDATE orders SET status = ?, chat_enabled = CASE WHEN ? = 1 THEN 1 ELSE chat_enabled END, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
    [req.body.status, shouldOpenChat, req.params.id]
  );
  if (shouldProvision && orderProduct.product_type !== "subdomain") {
    try {
      await provisionOrderIfNeeded(req.params.id);
    } catch (error) {
      await db.run(
        "INSERT INTO order_messages (order_id, sender_id, sender_role, message) VALUES (?, ?, 'admin', ?)",
        [req.params.id, req.user.id, `Provisioning otomatis gagal: ${error.message}`]
      );
    }
  }
  await logAdmin(req.user.id, `Mengubah status order #${req.params.id} menjadi ${req.body.status}`);
  res.json({ message: "Status pesanan berhasil diperbarui", order: await db.get("SELECT * FROM orders WHERE id = ?", [req.params.id]) });
});

adminRouter.get("/orders/:id/messages", async (req, res) => {
  const db = await getDb();
  const order = await db.get("SELECT * FROM orders WHERE id = ?", [req.params.id]);
  if (!order) return res.status(404).json({ message: "Pesanan tidak ditemukan" });
  if (!order.chat_enabled) return res.status(403).json({ message: "Chat belum dibuka. User harus upload bukti pembayaran dulu." });
  const messages = await db.all("SELECT * FROM order_messages WHERE order_id = ? ORDER BY created_at ASC", [order.id]);
  res.json({ messages });
});

adminRouter.post("/orders/:id/messages", async (req, res) => {
  const message = String(req.body.message || "").trim();
  if (!message) return res.status(400).json({ message: "Pesan tidak boleh kosong" });
  if (message.length > 800) return res.status(400).json({ message: "Pesan terlalu panjang" });

  const db = await getDb();
  const order = await db.get("SELECT * FROM orders WHERE id = ?", [req.params.id]);
  if (!order) return res.status(404).json({ message: "Pesanan tidak ditemukan" });
  if (!order.chat_enabled) return res.status(403).json({ message: "Chat belum dibuka. User harus upload bukti pembayaran dulu." });

  const result = await db.run(
    "INSERT INTO order_messages (order_id, sender_id, sender_role, message) VALUES (?, ?, 'admin', ?)",
    [order.id, req.user.id, message]
  );
  await logAdmin(req.user.id, `Mengirim chat order #${order.id}`);
  res.status(201).json({ message: "Pesan terkirim", chat: await db.get("SELECT * FROM order_messages WHERE id = ?", [result.lastID]) });
});

adminRouter.delete("/orders/:id/messages/:messageId", async (req, res) => {
  const db = await getDb();
  const order = await db.get("SELECT * FROM orders WHERE id = ?", [req.params.id]);
  if (!order) return res.status(404).json({ message: "Pesanan tidak ditemukan" });

  const message = await db.get(
    "SELECT * FROM order_messages WHERE id = ? AND order_id = ?",
    [req.params.messageId, order.id]
  );
  if (!message) return res.status(404).json({ message: "Pesan tidak ditemukan" });

  await db.run("DELETE FROM order_messages WHERE id = ?", [message.id]);
  await logAdmin(req.user.id, `Menghapus chat #${message.id} dari order #${order.id}`);
  res.json({ message: "Pesan berhasil dihapus" });
});
