import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import sqlite3 from "sqlite3";
import { open } from "sqlite";
import bcrypt from "bcryptjs";
import { env } from "../config/env.js";

let db;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const products = [
  ["Regular 512MB SSD", "Paket regular SSD hemat untuk website kecil, bot ringan, dan testing server. Mengacu plan 1 vCPU, 512 MB RAM, 10 GB SSD, 500 GB transfer.", "Regular", "1 vCPU", "512 MB", "10 GB SSD", "500 GB Transfer", "Singapore SGP1", 10000, 30],
  ["Regular 1GB SSD", "Paket regular SSD entry-level untuk panel kecil, API ringan, dan project awal.", "Regular", "1 vCPU", "1 GB", "25 GB SSD", "1000 GB Transfer", "Singapore SGP1", 15000, 26],
  ["Regular 2GB SSD", "Paket regular SSD seimbang untuk website, bot, dan database kecil.", "Regular", "1 vCPU", "2 GB", "50 GB SSD", "2 TB Transfer", "Singapore SGP1", 25000, 22],
  ["Regular 4GB SSD", "Paket regular SSD untuk aplikasi lebih aktif dengan 2 vCPU dan 4 GB RAM.", "Regular", "2 vCPU", "4 GB", "80 GB SSD", "4 TB Transfer", "Singapore SGP1", 45000, 16],
  ["Regular 8GB SSD", "Paket regular SSD performa menengah untuk workload produksi ringan.", "Regular", "4 vCPU", "8 GB", "160 GB SSD", "5 TB Transfer", "Singapore SGP1", 75000, 12],
  ["Premium Intel 1GB NVMe", "Premium Intel NVMe SSD untuk performa I/O lebih tinggi pada website dan aplikasi kecil.", "Premium Intel", "1 Intel vCPU", "1 GB", "35 GB NVMe SSD", "1000 GB Transfer", "Singapore SGP1", 18000, 18],
  ["Premium Intel 2GB NVMe", "Premium Intel NVMe SSD dengan 2 GB RAM untuk aplikasi dan panel yang lebih stabil.", "Premium Intel", "1 Intel vCPU", "2 GB", "70 GB NVMe SSD", "2 TB Transfer", "Singapore SGP1", 35000, 15],
  ["Premium Intel 4GB NVMe", "Premium Intel NVMe SSD cocok untuk website ramai, worker, dan database kecil.", "Premium Intel", "2 Intel vCPU", "4 GB", "120 GB NVMe SSD", "4 TB Transfer", "Singapore SGP1", 65000, 10],
  ["Premium Intel 8GB NVMe", "Premium Intel NVMe SSD populer untuk production app, panel hosting, dan service aktif.", "Premium Intel", "2 Intel vCPU", "8 GB", "160 GB NVMe SSD", "5 TB Transfer", "Singapore SGP1", 90000, 8],
  ["Premium AMD 1GB NVMe", "Premium AMD NVMe SSD untuk kebutuhan ringan di region yang mendukung AMD premium.", "Premium AMD", "1 AMD vCPU", "1 GB", "25 GB NVMe SSD", "1000 GB Transfer", "Singapore SGP1", 17000, 0],
  ["Premium AMD 2GB NVMe", "Premium AMD NVMe SSD dengan 2 GB RAM untuk aplikasi kecil dan bot aktif.", "Premium AMD", "1 AMD vCPU", "2 GB", "50 GB NVMe SSD", "2 TB Transfer", "Singapore SGP1", 32000, 0],
  ["Premium AMD 4GB NVMe", "Premium AMD NVMe SSD untuk workload menengah dengan 2 vCPU dan 4 GB RAM.", "Premium AMD", "2 AMD vCPU", "4 GB", "80 GB NVMe SSD", "4 TB Transfer", "Singapore SGP1", 60000, 0],
  ["Premium AMD 8GB NVMe", "Premium AMD NVMe SSD untuk workload aktif, namun saat ini tidak tersedia di SGP1.", "Premium AMD", "4 AMD vCPU", "8 GB", "160 GB NVMe SSD", "5 TB Transfer", "Singapore SGP1", 85000, 0]
];

const databaseProducts = [
  ["Database MongoDB Basic Regular 1GB", "Managed database cluster MongoDB v8.0 untuk aplikasi dokumen, katalog produk, session, dan data fleksibel. Basic Shared CPU memakai SSD storage.", "Database Regular", "1 vCPU", "1 GB", "Minimum 15 GiB SSD", "MongoDB v8.0", "Singapore SGP1", 20000, 20],
  ["Database MongoDB Basic Regular 2GB", "MongoDB v8.0 Basic Regular untuk aplikasi kecil-menengah dengan kapasitas RAM lebih lega dan storage minimum 34 GiB.", "Database Regular", "1 vCPU", "2 GB", "Minimum 34 GiB SSD", "MongoDB v8.0", "Singapore SGP1", 35000, 16],
  ["Database MongoDB Basic Regular 4GB", "MongoDB v8.0 Basic Regular dengan 2 vCPU dan 4 GB RAM untuk workload dokumen yang lebih aktif.", "Database Regular", "2 vCPU", "4 GB", "Minimum 56 GiB SSD", "MongoDB v8.0", "Singapore SGP1", 65000, 12],
  ["Database MongoDB Premium AMD 1GB", "MongoDB v8.0 Basic Premium AMD NVMe untuk performa disk lebih cepat pada workload dokumen ringan.", "Database Premium AMD", "1 vCPU", "1 GB", "Minimum 20 GiB NVMe", "MongoDB v8.0", "Singapore SGP1", 25000, 14],
  ["Database MongoDB Premium AMD 2GB", "MongoDB v8.0 Premium AMD dengan 2 GB RAM dan storage minimum 40 GiB untuk aplikasi yang lebih responsif.", "Database Premium AMD", "1 vCPU", "2 GB", "Minimum 40 GiB NVMe", "MongoDB v8.0", "Singapore SGP1", 45000, 12],
  ["Database MongoDB Premium AMD 4GB", "MongoDB v8.0 Premium AMD dengan 2 vCPU dan 4 GB RAM untuk database production kecil.", "Database Premium AMD", "2 vCPU", "4 GB", "Minimum 70 GiB NVMe", "MongoDB v8.0", "Singapore SGP1", 80000, 8],
  ["Database MongoDB Premium Intel 1GB", "MongoDB v8.0 Premium Intel NVMe untuk performa stabil pada aplikasi dokumen dan API.", "Database Premium Intel", "1 vCPU", "1 GB", "Minimum 25 GiB NVMe", "MongoDB v8.0", "Singapore SGP1", 28000, 14],
  ["Database MongoDB Premium Intel 2GB", "MongoDB v8.0 Premium Intel dengan 2 GB RAM dan storage minimum 50 GiB untuk workload stabil.", "Database Premium Intel", "1 vCPU", "2 GB", "Minimum 50 GiB NVMe", "MongoDB v8.0", "Singapore SGP1", 50000, 12],
  ["Database MongoDB Premium Intel 4GB", "MongoDB v8.0 Premium Intel dengan 2 vCPU, 4 GB RAM, dan storage minimum 100 GiB.", "Database Premium Intel", "2 vCPU", "4 GB", "Minimum 100 GiB NVMe", "MongoDB v8.0", "Singapore SGP1", 90000, 8],
  ["Database MongoDB Premium Intel 8GB", "MongoDB v8.0 Premium Intel untuk workload production dengan 2 vCPU, 8 GB RAM, dan storage minimum 125 GiB.", "Database Premium Intel", "2 vCPU", "8 GB", "Minimum 125 GiB NVMe", "MongoDB v8.0", "Singapore SGP1", 100000, 6],
  ["Database PostgreSQL v18", "Managed PostgreSQL v18 untuk relational database, transaksi, dashboard, SaaS, dan aplikasi bisnis.", "Database Engine", "Scalable", "By plan", "SSD / NVMe", "PostgreSQL v18", "Singapore SGP1", 20000, 20],
  ["Database MySQL v8", "Managed MySQL v8 untuk aplikasi web umum, CMS, toko online, dan backend relational sederhana.", "Database Engine", "Scalable", "By plan", "SSD / NVMe", "MySQL v8", "Singapore SGP1", 18000, 20],
  ["Database Kafka v3.8", "Managed Kafka v3.8 untuk streaming event, queue, pipeline data, dan integrasi microservice.", "Database Engine", "Cluster", "By plan", "Streaming storage", "Kafka v3.8", "Singapore SGP1", 75000, 10],
  ["Database Valkey v8", "Managed Valkey v8 untuk caching, session store, queue ringan, dan workload key-value cepat.", "Database Engine", "Scalable", "By plan", "Memory optimized", "Valkey v8", "Singapore SGP1", 15000, 15],
  ["Database OpenSearch v2.19", "Managed OpenSearch v2.19 untuk search, log analytics, indexing, dan vector/search workload.", "Database Engine", "Cluster", "By plan", "Search storage", "OpenSearch v2.19", "Singapore SGP1", 85000, 10]
];

const panelProducts = [
  ["Panel Pterodactyl RAM 4GB CPU 200%", "Server panel Pterodactyl otomatis untuk bot, game ringan, dan aplikasi Node/Python kecil. Setelah pembayaran valid, akun panel dan server dibuat otomatis.", "Pterodactyl Panel", "CPU 200%", "4 GB", "10 GB Disk", "Panel Server", "Panel Otomatis", 3000, 50],
  ["Panel Pterodactyl RAM 5GB CPU 300%", "Server panel Pterodactyl otomatis dengan resource lebih lega untuk workload aktif.", "Pterodactyl Panel", "CPU 300%", "5 GB", "10 GB Disk", "Panel Server", "Panel Otomatis", 4000, 50],
  ["Panel Pterodactyl RAM 6GB CPU Unlimited", "Server panel Pterodactyl otomatis RAM 6GB dengan CPU unlimited sesuai kebijakan node panel.", "Pterodactyl Panel", "CPU Unlimited", "6 GB", "10 GB Disk", "Panel Server", "Panel Otomatis", 5000, 50],
  ["Panel Pterodactyl RAM 7GB CPU Unlimited", "Server panel Pterodactyl otomatis RAM 7GB untuk kebutuhan lebih besar.", "Pterodactyl Panel", "CPU Unlimited", "7 GB", "10 GB Disk", "Panel Server", "Panel Otomatis", 6000, 50],
  ["Panel Pterodactyl RAM 8GB CPU Unlimited", "Server panel Pterodactyl otomatis RAM 8GB untuk bot dan service aktif.", "Pterodactyl Panel", "CPU Unlimited", "8 GB", "10 GB Disk", "Panel Server", "Panel Otomatis", 7000, 50],
  ["Panel Pterodactyl RAM 9GB CPU Unlimited", "Server panel Pterodactyl otomatis RAM 9GB dengan resource besar.", "Pterodactyl Panel", "CPU Unlimited", "9 GB", "10 GB Disk", "Panel Server", "Panel Otomatis", 8000, 50],
  ["Panel Pterodactyl RAM 10GB CPU Unlimited", "Server panel Pterodactyl otomatis RAM 10GB untuk workload yang lebih berat.", "Pterodactyl Panel", "CPU Unlimited", "10 GB", "10 GB Disk", "Panel Server", "Panel Otomatis", 9000, 50],
  ["Boost RAM & CPU Unlimited", "Paket boost resource panel untuk kebutuhan tambahan RAM dan CPU unlimited.", "Pterodactyl Panel", "CPU Unlimited", "Boost RAM", "Add-on", "Panel Add-on", "Panel Otomatis", 10000, 50],
  ["Reseller Panel Pterodactyl", "Akses reseller panel permanen. Bayaran bulanan/perpanjangan mengikuti harga beli panel: Rp10.000 per bulan.", "Pterodactyl Panel", "Reseller", "By plan", "Panel Access", "Reseller Panel", "Panel Otomatis", 10000, 50],
  ["Admin Panel Pterodactyl", "Akses admin panel permanen. Bayaran bulanan/perpanjangan mengikuti harga beli panel: Rp20.000 per bulan.", "Pterodactyl Panel", "Admin", "By plan", "Panel Access", "Admin Panel", "Panel Otomatis", 20000, 50]
];

const subdomainProducts = [
  ["Subdomain Custom example.test", "Buat subdomain custom otomatis di Cloudflare. Pembeli bebas memilih nama subdomain selama belum digunakan, contoh namauser.example.test.", "Subdomain Cloudflare", "DNS Cloudflare", "Custom", "DNS Record", "Subdomain", "example.test", 1250, 500],
  ["Subdomain Custom uwu-depoistn.store", "Buat subdomain custom otomatis di Cloudflare. Pembeli bebas memilih nama subdomain selama belum digunakan, contoh namauser.uwu-depoistn.store.", "Subdomain Cloudflare", "DNS Cloudflare", "Custom", "DNS Record", "Subdomain", "uwu-depoistn.store", 1250, 500]
];

const operatingSystems = [
  ["Ubuntu", "24.04 (LTS) x64", "Recommended untuk website, bot, panel hosting, dan server umum.", "Recommended", 1],
  ["Debian", "13 x64", "Distribusi stabil dan ringan untuk server production minimalis.", "Stable & Secure", 1],
  ["Fedora", "43 x64", "Image modern untuk developer. Requires an SSH Key.", "Requires SSH Key", 1],
  ["Rocky Linux", "10 x64", "RHEL-compatible untuk workload enterprise dan panel tertentu.", "Production Ready", 1],
  ["AlmaLinux", "10 x64", "Alternatif RHEL-compatible untuk cPanel/WHM dan server enterprise.", "RHEL-compatible", 1]
];

export async function getDb() {
  if (db) return db;

  const dbPath = env.databaseUrl.replace("sqlite://", "");
  const resolved = path.isAbsolute(dbPath) ? dbPath : path.resolve(__dirname, "../../", dbPath);
  fs.mkdirSync(path.dirname(resolved), { recursive: true });

  db = await open({ filename: resolved, driver: sqlite3.Database });
  await db.exec("PRAGMA foreign_keys = ON");
  return db;
}

export async function initDb() {
  const database = await getDb();

  await database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      telegram_id TEXT,
      telegram_photo_url TEXT,
      role TEXT NOT NULL DEFAULT 'user',
      password_hash TEXT,
      is_verified INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS otps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      otp_code TEXT NOT NULL,
      expires_at DATETIME NOT NULL,
      is_used INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS telegram_register_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      start_token TEXT NOT NULL UNIQUE,
      otp_code TEXT,
      expires_at DATETIME NOT NULL,
      is_completed INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_type TEXT NOT NULL DEFAULT 'vps',
      name TEXT NOT NULL,
      processor_type TEXT NOT NULL DEFAULT 'Intel',
      description TEXT NOT NULL,
      cpu TEXT NOT NULL,
      ram TEXT NOT NULL,
      storage TEXT NOT NULL,
      bandwidth TEXT NOT NULL,
      location TEXT NOT NULL,
      billing_options TEXT NOT NULL DEFAULT '1 bulan, 2 bulan, 3 bulan, 6 bulan, 12 bulan',
      price INTEGER NOT NULL,
      stock INTEGER NOT NULL DEFAULT 0,
      view_count INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS operating_systems (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      version TEXT NOT NULL,
      recommended TEXT NOT NULL,
      status_text TEXT NOT NULL,
      is_available INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      invoice_code TEXT NOT NULL UNIQUE,
      price INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      operating_system TEXT NOT NULL,
      server_location TEXT NOT NULL,
      billing_duration TEXT NOT NULL,
      payment_proof_path TEXT,
      payment_uploaded_at DATETIME,
      chat_enabled INTEGER NOT NULL DEFAULT 0,
      vps_ip TEXT,
      vps_username TEXT,
      vps_password TEXT,
      subdomain_label TEXT,
      subdomain_fqdn TEXT,
      subdomain_dns_type TEXT,
      subdomain_target TEXT,
      subdomain_proxied INTEGER,
      cloudflare_record_id TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS admin_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      admin_id INTEGER NOT NULL,
      action TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (admin_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS order_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      sender_id INTEGER NOT NULL,
      sender_role TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  const productColumns = await database.all("PRAGMA table_info(products)");
  if (!productColumns.some((column) => column.name === "processor_type")) {
    await database.exec("ALTER TABLE products ADD COLUMN processor_type TEXT NOT NULL DEFAULT 'Intel'");
  }
  if (!productColumns.some((column) => column.name === "product_type")) {
    await database.exec("ALTER TABLE products ADD COLUMN product_type TEXT NOT NULL DEFAULT 'vps'");
  }
  if (!productColumns.some((column) => column.name === "view_count")) {
    await database.exec("ALTER TABLE products ADD COLUMN view_count INTEGER NOT NULL DEFAULT 0");
  }
  if (!productColumns.some((column) => column.name === "billing_options")) {
    await database.exec("ALTER TABLE products ADD COLUMN billing_options TEXT NOT NULL DEFAULT '1 bulan, 2 bulan, 3 bulan, 6 bulan, 12 bulan'");
  }

  const userColumns = await database.all("PRAGMA table_info(users)");
  if (!userColumns.some((column) => column.name === "telegram_id")) {
    await database.exec("ALTER TABLE users ADD COLUMN telegram_id TEXT");
  }
  if (!userColumns.some((column) => column.name === "telegram_photo_url")) {
    await database.exec("ALTER TABLE users ADD COLUMN telegram_photo_url TEXT");
  }
  if (!userColumns.some((column) => column.name === "is_verified")) {
    await database.exec("ALTER TABLE users ADD COLUMN is_verified INTEGER NOT NULL DEFAULT 0");
  }
  if (!userColumns.some((column) => column.name === "status")) {
    await database.exec("ALTER TABLE users ADD COLUMN status TEXT NOT NULL DEFAULT 'active'");
  }

  const orderColumns = await database.all("PRAGMA table_info(orders)");
  if (!orderColumns.some((column) => column.name === "payment_proof_path")) {
    await database.exec("ALTER TABLE orders ADD COLUMN payment_proof_path TEXT");
  }
  if (!orderColumns.some((column) => column.name === "payment_uploaded_at")) {
    await database.exec("ALTER TABLE orders ADD COLUMN payment_uploaded_at DATETIME");
  }
  if (!orderColumns.some((column) => column.name === "chat_enabled")) {
    await database.exec("ALTER TABLE orders ADD COLUMN chat_enabled INTEGER NOT NULL DEFAULT 0");
  }
  if (!orderColumns.some((column) => column.name === "subdomain_label")) {
    await database.exec("ALTER TABLE orders ADD COLUMN subdomain_label TEXT");
  }
  if (!orderColumns.some((column) => column.name === "subdomain_fqdn")) {
    await database.exec("ALTER TABLE orders ADD COLUMN subdomain_fqdn TEXT");
  }
  if (!orderColumns.some((column) => column.name === "cloudflare_record_id")) {
    await database.exec("ALTER TABLE orders ADD COLUMN cloudflare_record_id TEXT");
  }
  if (!orderColumns.some((column) => column.name === "subdomain_dns_type")) {
    await database.exec("ALTER TABLE orders ADD COLUMN subdomain_dns_type TEXT");
  }
  if (!orderColumns.some((column) => column.name === "subdomain_target")) {
    await database.exec("ALTER TABLE orders ADD COLUMN subdomain_target TEXT");
  }
  if (!orderColumns.some((column) => column.name === "subdomain_proxied")) {
    await database.exec("ALTER TABLE orders ADD COLUMN subdomain_proxied INTEGER");
  }

  if (env.seedCatalog) {
    const hasDigitalOceanSeed = await database.get("SELECT id FROM products WHERE name = 'Regular 512MB SSD' LIMIT 1");
    if (!hasDigitalOceanSeed) {
      await database.run(
        "UPDATE products SET status = 'inactive' WHERE name LIKE 'VPS %' OR name LIKE '%Intel' OR name LIKE '%AMD'"
      );
      for (const item of products) {
        await database.run(
          "INSERT INTO products (name, description, processor_type, cpu, ram, storage, bandwidth, location, price, stock) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
          item
        );
      }
    }

    const hasDatabaseSeed = await database.get("SELECT id FROM products WHERE name = 'Database MongoDB Basic Regular 1GB' LIMIT 1");
    if (!hasDatabaseSeed) {
      for (const item of databaseProducts) {
        await database.run(
          "INSERT INTO products (name, description, processor_type, cpu, ram, storage, bandwidth, location, price, stock) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
          item
        );
      }
    }

    const hasPanelSeed = await database.get("SELECT id FROM products WHERE name = 'Panel Pterodactyl RAM 4GB CPU 200%' LIMIT 1");
    if (!hasPanelSeed) {
      for (const item of panelProducts) {
        await database.run(
          "INSERT INTO products (product_type, name, description, processor_type, cpu, ram, storage, bandwidth, location, price, stock) VALUES ('panel', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
          item
        );
      }
    }

    for (const item of subdomainProducts) {
      const hasSubdomainSeed = await database.get("SELECT id FROM products WHERE name = ? LIMIT 1", [item[0]]);
      if (!hasSubdomainSeed) {
        await database.run(
          "INSERT INTO products (product_type, name, description, processor_type, cpu, ram, storage, bandwidth, location, price, stock) VALUES ('subdomain', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
          item
        );
      }
    }

    await database.run("UPDATE products SET product_type = 'database' WHERE name LIKE 'Database %'");
    await database.run("UPDATE products SET product_type = 'panel' WHERE processor_type = 'Pterodactyl Panel'");
    await database.run("UPDATE products SET product_type = 'subdomain' WHERE processor_type = 'Subdomain Cloudflare'");
    await database.run("UPDATE products SET product_type = 'vps' WHERE name NOT LIKE 'Database %' AND processor_type != 'Pterodactyl Panel' AND processor_type != 'Subdomain Cloudflare'");
    await database.run("UPDATE products SET billing_options = '1 bulan, 2 bulan, 3 bulan, 6 bulan, 12 bulan' WHERE billing_options IS NULL OR TRIM(billing_options) = ''");
    for (const item of [...products, ...databaseProducts, ...panelProducts, ...subdomainProducts]) {
      await database.run("UPDATE products SET price = ? WHERE name = ?", [item[8], item[0]]);
    }
    for (const item of panelProducts) {
      await database.run("UPDATE products SET description = ? WHERE name = ?", [item[1], item[0]]);
    }
    for (const item of subdomainProducts) {
      await database.run(
        "UPDATE products SET description = ?, cpu = ?, ram = ?, storage = ?, bandwidth = ?, location = ?, price = ?, product_type = 'subdomain', status = 'active' WHERE name = ?",
        [item[1], item[3], item[4], item[5], item[6], item[7], item[8], item[0]]
      );
    }

  }

  for (const item of operatingSystems) {
    await database.run(
      `INSERT INTO operating_systems (name, version, recommended, status_text, is_available)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(name) DO UPDATE SET
       version = excluded.version,
       recommended = excluded.recommended,
       status_text = excluded.status_text,
       is_available = excluded.is_available`,
      item
    );
  }
  await database.run("UPDATE operating_systems SET is_available = 0 WHERE name NOT IN (?, ?, ?, ?, ?)", operatingSystems.map((item) => item[0]));

  const admin = await database.get("SELECT id FROM users WHERE role = 'admin' LIMIT 1");
  if (!admin) {
    const hash = await bcrypt.hash(env.adminPassword, 12);
    await database.run(
      "INSERT INTO users (username, email, role, password_hash, is_verified) VALUES (?, ?, 'admin', ?, 1)",
      [env.adminUsername, env.adminEmail, hash]
    );
  } else {
    await database.run("UPDATE users SET is_verified = 1 WHERE role = 'admin'");
  }
}
