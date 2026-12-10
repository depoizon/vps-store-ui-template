import crypto from "crypto";
import { env } from "../config/env.js";
import { getDb } from "../db/database.js";
import { createCloudflareSubdomain } from "./cloudflare.js";

function requirePterodactylConfig() {
  const missing = [];
  if (!env.pterodactylUrl) missing.push("PTERODACTYL_URL");
  if (!env.pterodactylApiKey) missing.push("PTERODACTYL_API_KEY");
  if (!env.pterodactylLocationId && !env.pterodactylAllocationId) missing.push("PTERODACTYL_LOCATION_ID atau PTERODACTYL_ALLOCATION_ID");
  if (!env.pterodactylEggId) missing.push("PTERODACTYL_EGG_ID");
  if (missing.length) throw new Error(`Konfigurasi Pterodactyl belum lengkap: ${missing.join(", ")}`);
}

function panelUrl(pathname) {
  return `${env.pterodactylUrl.replace(/\/+$/, "")}${pathname}`;
}

async function pteroRequest(pathname, options = {}) {
  requirePterodactylConfig();
  const response = await fetch(panelUrl(pathname), {
    ...options,
    headers: {
      Authorization: `Bearer ${env.pterodactylApiKey}`,
      Accept: "Application/vnd.pterodactyl.v1+json",
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = payload.errors?.[0]?.detail || payload.message || `HTTP ${response.status}`;
    const error = new Error(`Pterodactyl API gagal: ${detail}`);
    error.status = response.status;
    error.payload = payload;
    throw error;
  }
  return payload;
}

function parseRamMb(value) {
  const text = String(value || "").toUpperCase();
  const amount = Number(text.replace(",", ".").match(/[\d.]+/)?.[0] || 0);
  if (!amount) return 1024;
  return text.includes("GB") ? Math.round(amount * 1024) : Math.round(amount);
}

function parseCpu(value) {
  const text = String(value || "").toUpperCase();
  if (text.includes("UNLIMITED")) return 0;
  return Number(text.match(/\d+/)?.[0] || 100);
}

function safeUsername(order, user) {
  const base = (user.username || user.email.split("@")[0] || `user${user.id}`).toLowerCase().replace(/[^a-z0-9_]/g, "_");
  return `${base}_${order.invoice_code.slice(-6).toLowerCase()}`.slice(0, 32);
}

function makePassword() {
  return crypto.randomBytes(12).toString("base64url");
}

function parseEnvironment() {
  try {
    return JSON.parse(env.pterodactylEnvironment || "{}");
  } catch {
    return {};
  }
}

async function findPterodactylUser(user) {
  const externalId = `vps-store-user-${user.id}`;
  try {
    const found = await pteroRequest(`/api/application/users/external/${encodeURIComponent(externalId)}`);
    return found.attributes;
  } catch (error) {
    if (error.status !== 404) throw error;
  }

  const byEmail = await pteroRequest(`/api/application/users?filter[email]=${encodeURIComponent(user.email)}`);
  return byEmail.data?.[0]?.attributes || null;
}

async function createPterodactylUser(order, user, password) {
  const existing = await findPterodactylUser(user);
  if (existing) {
    const updated = await pteroRequest(`/api/application/users/${existing.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        email: existing.email,
        username: existing.username,
        first_name: existing.first_name || user.username || "Store",
        last_name: existing.last_name || "Customer",
        password
      })
    });
    return updated.attributes;
  }

  const username = safeUsername(order, user);
  const payload = {
    external_id: `vps-store-user-${user.id}`,
    email: user.email,
    username,
    first_name: user.username || "Store",
    last_name: "Customer",
    password,
    root_admin: false,
    language: "en"
  };
  const created = await pteroRequest("/api/application/users", {
    method: "POST",
    body: JSON.stringify(payload)
  });
  return created.attributes;
}

async function createPterodactylServer(order, product, panelUser) {
  const limits = {
    memory: parseRamMb(product.ram),
    swap: 0,
    disk: env.pterodactylDiskMb,
    io: 500,
    cpu: parseCpu(product.cpu)
  };
  const allocation = env.pterodactylAllocationId ? { default: env.pterodactylAllocationId } : undefined;
  const deploy = !env.pterodactylAllocationId ? {
    locations: [env.pterodactylLocationId],
    dedicated_ip: false,
    port_range: []
  } : undefined;

  const payload = {
    external_id: `vps-store-order-${order.id}`,
    name: order.invoice_code,
    description: product.name,
    user: panelUser.id,
    egg: env.pterodactylEggId,
    docker_image: env.pterodactylDockerImage || undefined,
    startup: env.pterodactylStartup || undefined,
    environment: parseEnvironment(),
    limits,
    feature_limits: {
      databases: env.pterodactylDatabases,
      allocations: env.pterodactylAllocations,
      backups: env.pterodactylBackups
    },
    allocation,
    deploy,
    start_on_completion: true,
    oom_disabled: false
  };

  const created = await pteroRequest("/api/application/servers", {
    method: "POST",
    body: JSON.stringify(payload)
  });
  return created.attributes;
}

export async function provisionOrderIfNeeded(orderId) {
  const db = await getDb();
  const row = await db.get(
    `SELECT orders.*, products.product_type, products.name as product_name, products.cpu, products.ram, products.storage, products.bandwidth, users.email, users.username
     FROM orders
     JOIN products ON products.id = orders.product_id
     JOIN users ON users.id = orders.user_id
     WHERE orders.id = ?`,
    [orderId]
  );
  if (!row) return { skipped: true, reason: "not_found" };

  if (row.product_type === "subdomain") {
    if (row.cloudflare_record_id) return { skipped: true, reason: "already_provisioned" };
    const record = await createCloudflareSubdomain({
      label: row.subdomain_label,
      zoneName: row.server_location,
      type: row.subdomain_dns_type,
      target: row.subdomain_target,
      proxied: Boolean(row.subdomain_proxied)
    });
    await db.run(
      `UPDATE orders
       SET subdomain_label = ?, subdomain_fqdn = ?, subdomain_dns_type = ?, subdomain_target = ?, subdomain_proxied = ?, cloudflare_record_id = ?, vps_ip = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [record.label, record.fqdn, record.type, record.target, record.proxied ? 1 : 0, record.id, `https://${record.fqdn}`, row.id]
    );

    const admin = await db.get("SELECT id FROM users WHERE role = 'admin' ORDER BY id ASC LIMIT 1");
    await db.run(
      "INSERT INTO order_messages (order_id, sender_id, sender_role, message) VALUES (?, ?, 'admin', ?)",
      [row.id, admin?.id || row.user_id, `Subdomain otomatis berhasil dibuat: https://${record.fqdn} | Type: ${record.type} | Target: ${record.target} | Cloudflare Proxy: ${record.proxied ? "ON" : "OFF"}`]
    );
    return { provider: "cloudflare", record };
  }

  if (row.product_type !== "panel") return { skipped: true, reason: "not_supported" };
  if (row.vps_username || row.vps_ip) return { skipped: true, reason: "already_provisioned" };

  const password = makePassword();
  const user = { id: row.user_id, email: row.email, username: row.username };
  const product = { name: row.product_name, cpu: row.cpu, ram: row.ram, storage: row.storage, bandwidth: row.bandwidth };
  const panelUser = await createPterodactylUser(row, user, password);
  const server = await createPterodactylServer(row, product, panelUser);
  const panelLogin = env.pterodactylUrl.replace(/\/+$/, "");

  await db.run(
    `UPDATE orders
     SET vps_ip = ?, vps_username = ?, vps_password = ?, status = 'active', updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [panelLogin, panelUser.username, password, row.id]
  );

  const admin = await db.get("SELECT id FROM users WHERE role = 'admin' ORDER BY id ASC LIMIT 1");
  await db.run(
    "INSERT INTO order_messages (order_id, sender_id, sender_role, message) VALUES (?, ?, 'admin', ?)",
    [row.id, admin?.id || row.user_id, `Panel otomatis berhasil dibuat. Login: ${panelLogin} | Username: ${panelUser.username} | Password: ${password} | Server ID: ${server.identifier || server.uuid || server.id}`]
  );

  return { provider: "pterodactyl", panelUser, server };
}

export async function createVpsOrder(order) {
  return {
    provider: "manual",
    message: "Order tersimpan. Provisioning otomatis dijalankan setelah bukti pembayaran atau status diproses admin.",
    order_reference: order.invoice_code
  };
}
