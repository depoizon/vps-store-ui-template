import express from "express";
import { getDb } from "../db/database.js";
import { findCloudflareDnsRecord, validateSubdomainLabel } from "../services/cloudflare.js";

export const productRouter = express.Router();

function ramSortValue(value) {
  const text = String(value || "").trim().toUpperCase();
  const amount = Number(text.replace(",", ".").match(/[\d.]+/)?.[0] || 0);
  if (text.includes("GB")) return amount * 1024;
  if (text.includes("MB")) return amount;
  return Number.MAX_SAFE_INTEGER;
}

productRouter.get("/", async (req, res) => {
  const db = await getDb();
  const { search = "", location = "", ram = "", processor = "", category = "vps", sort = "", minPrice = "", maxPrice = "" } = req.query;
  const where = ["status = 'active'"];
  const params = [];

  if (["database", "vps", "panel", "subdomain"].includes(category)) {
    where.push("product_type = ?");
    params.push(category);
  }

  if (search) {
    where.push("(name LIKE ? OR description LIKE ?)");
    params.push(`%${search}%`, `%${search}%`);
  }
  if (location) {
    where.push("location = ?");
    params.push(location);
  }
  if (ram) {
    where.push("ram = ?");
    params.push(ram);
  }
  if (processor) {
    where.push("processor_type = ?");
    params.push(processor);
  }
  if (minPrice) {
    where.push("price >= ?");
    params.push(Number(minPrice));
  }
  if (maxPrice) {
    where.push("price <= ?");
    params.push(Number(maxPrice));
  }

  const order = sort === "price_desc" ? "price DESC" : sort === "price_asc" ? "price ASC" : "created_at ASC";
  const products = await db.all(`SELECT * FROM products WHERE ${where.join(" AND ")} ORDER BY ${order}`, params);
  const filterWhere = ["database", "vps", "panel", "subdomain"].includes(category) ? "status = 'active' AND product_type = ?" : "status = 'active'";
  const filterParams = ["database", "vps", "panel", "subdomain"].includes(category) ? [category] : [];
  const rams = (await db.all(`SELECT DISTINCT ram FROM products WHERE ${filterWhere}`, filterParams))
    .map((x) => x.ram)
    .sort((a, b) => ramSortValue(a) - ramSortValue(b) || String(a).localeCompare(String(b)));

  const filters = {
    locations: (await db.all(`SELECT DISTINCT location FROM products WHERE ${filterWhere} ORDER BY location`, filterParams)).map((x) => x.location),
    rams,
    processors: (await db.all(`SELECT DISTINCT processor_type FROM products WHERE ${filterWhere} ORDER BY processor_type`, filterParams)).map((x) => x.processor_type)
  };
  res.json({ products, filters });
});

productRouter.get("/subdomains/check", async (req, res) => {
  const db = await getDb();
  let zoneName = req.query.zone || "";
  if (req.query.product_id) {
    const product = await db.get("SELECT location FROM products WHERE id = ? AND product_type = 'subdomain'", [req.query.product_id]);
    zoneName = product?.location || zoneName;
  }
  const validation = validateSubdomainLabel(req.query.name, zoneName);
  if (!validation.valid) return res.status(400).json({ available: false, message: validation.message });

  const used = await db.get(
    `SELECT id FROM orders
     WHERE subdomain_fqdn = ?
     AND status NOT IN ('cancelled', 'expired', 'failed', 'refund')
     LIMIT 1`,
    [validation.fqdn]
  );
  if (used) return res.json({ available: false, fqdn: validation.fqdn, message: "Subdomain sudah digunakan" });

  try {
    const existing = await findCloudflareDnsRecord(validation.fqdn, "", validation.zoneName);
    if (existing) return res.json({ available: false, fqdn: validation.fqdn, message: "Subdomain sudah ada di Cloudflare" });
  } catch {
    return res.json({ available: true, fqdn: validation.fqdn, message: "Subdomain belum ada di order. Cek Cloudflare akan dilakukan saat aktivasi." });
  }

  res.json({ available: true, fqdn: validation.fqdn, message: "Subdomain tersedia" });
});

productRouter.get("/:id", async (req, res) => {
  const db = await getDb();
  await db.run("UPDATE products SET view_count = view_count + 1 WHERE id = ?", [req.params.id]);
  const product = await db.get("SELECT * FROM products WHERE id = ?", [req.params.id]);
  if (!product) return res.status(404).json({ message: "Produk tidak ditemukan" });
  res.json({ product });
});
