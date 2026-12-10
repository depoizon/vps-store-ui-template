import { env } from "../config/env.js";

const reservedLabels = new Set(["admin", "api", "app", "cdn", "cpanel", "ftp", "mail", "ns1", "ns2", "panel", "root", "ssh", "store", "support", "www"]);

export function normalizeSubdomainLabel(value) {
  return String(value || "").trim().toLowerCase();
}

export function normalizeZoneName(value) {
  return String(value || env.cloudflareZoneName || "").trim().toLowerCase().replace(/^\.+|\.+$/g, "");
}

export function validateSubdomainLabel(value, zoneName = env.cloudflareZoneName) {
  const label = normalizeSubdomainLabel(value);
  const zone = normalizeZoneName(zoneName);
  if (!label) return { valid: false, message: "Nama subdomain wajib diisi" };
  if (!zone) return { valid: false, message: "Zone subdomain belum disetel" };
  if (label.length < 3 || label.length > 32) return { valid: false, message: "Nama subdomain harus 3-32 karakter" };
  if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])$/.test(label)) {
    return { valid: false, message: "Subdomain hanya boleh huruf, angka, dan strip. Tidak boleh diawali/diakhiri strip" };
  }
  if (label.includes("--")) return { valid: false, message: "Subdomain tidak boleh memakai strip berurutan" };
  if (reservedLabels.has(label)) return { valid: false, message: "Nama subdomain ini tidak tersedia" };
  return { valid: true, label, zoneName: zone, fqdn: `${label}.${zone}` };
}

export function normalizeDnsType(value) {
  return String(value || "A").trim().toUpperCase();
}

export function validateDnsTarget(typeValue, targetValue) {
  const type = normalizeDnsType(typeValue);
  const target = String(targetValue || env.cloudflareDnsTarget || "").trim();
  if (!["A", "AAAA", "CNAME"].includes(type)) {
    return { valid: false, message: "Tipe DNS hanya mendukung A, AAAA, atau CNAME" };
  }
  if (!target) return { valid: false, message: "Target DNS wajib diisi" };
  if (type === "A" && !/^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/.test(target)) {
    return { valid: false, message: "Target A record harus berupa IPv4 yang valid" };
  }
  if (type === "AAAA" && !/^[0-9a-f:]+$/i.test(target)) {
    return { valid: false, message: "Target AAAA record harus berupa IPv6 yang valid" };
  }
  if (type === "CNAME") {
    const cleaned = target.replace(/\.$/, "");
    if (!/^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i.test(cleaned)) {
      return { valid: false, message: "Target CNAME harus berupa domain yang valid" };
    }
    return { valid: true, type, target: cleaned };
  }
  return { valid: true, type, target };
}

function getCloudflareConfig(zoneName = env.cloudflareZoneName) {
  const zone = normalizeZoneName(zoneName);
  const primary = {
    apiToken: env.cloudflareApiToken,
    authEmail: env.cloudflareAuthEmail,
    globalApiKey: env.cloudflareGlobalApiKey,
    zoneId: env.cloudflareZoneId,
    zoneName: normalizeZoneName(env.cloudflareZoneName)
  };
  const secondary = {
    apiToken: env.cloudflareSecondaryApiToken,
    authEmail: env.cloudflareAuthEmail,
    globalApiKey: "",
    zoneId: env.cloudflareSecondaryZoneId,
    zoneName: normalizeZoneName(env.cloudflareSecondaryZoneName)
  };
  if (secondary.zoneName && zone === secondary.zoneName) return secondary;
  return primary;
}

function requireCloudflareConfig(config) {
  const missing = [];
  if (!config.apiToken && !config.globalApiKey) missing.push("CLOUDFLARE_API_TOKEN atau CLOUDFLARE_GLOBAL_API_KEY");
  if (config.globalApiKey && !config.authEmail) missing.push("CLOUDFLARE_AUTH_EMAIL");
  if (!config.zoneName) missing.push("CLOUDFLARE_ZONE_NAME");
  if (missing.length) throw new Error(`Konfigurasi Cloudflare belum lengkap: ${missing.join(", ")}`);
}

function cloudflareAuthHeaders(config) {
  const key = config.globalApiKey || (/^[a-f0-9]{40}$/i.test(config.apiToken) ? config.apiToken : "");
  if (key && config.authEmail) {
    return {
      "X-Auth-Email": config.authEmail,
      "X-Auth-Key": key
    };
  }
  return { Authorization: `Bearer ${config.apiToken}` };
}

async function cloudflareRequest(pathname, options = {}, zoneName = env.cloudflareZoneName) {
  const config = getCloudflareConfig(zoneName);
  requireCloudflareConfig(config);
  const response = await fetch(`https://api.cloudflare.com/client/v4${pathname}`, {
    ...options,
    headers: {
      ...cloudflareAuthHeaders(config),
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.success === false) {
    const detail = payload.errors?.[0]?.message || payload.message || `HTTP ${response.status}`;
    const error = new Error(`Cloudflare API gagal: ${detail}`);
    error.status = response.status;
    error.payload = payload;
    throw error;
  }
  return payload;
}

const cachedZoneIds = new Map();

export async function getCloudflareZoneId(zoneName = env.cloudflareZoneName) {
  const config = getCloudflareConfig(zoneName);
  if (config.zoneId) return config.zoneId;
  const zone = normalizeZoneName(config.zoneName);
  if (cachedZoneIds.has(zone)) return cachedZoneIds.get(zone);
  const payload = await cloudflareRequest(`/zones?name=${encodeURIComponent(zone)}&status=active`, {}, zone);
  const foundZone = payload.result?.[0];
  if (!foundZone?.id) throw new Error(`Zone Cloudflare ${config.zoneName} tidak ditemukan`);
  cachedZoneIds.set(zone, foundZone.id);
  return foundZone.id;
}

export async function findCloudflareDnsRecord(fqdn, typeValue = "", zoneName = env.cloudflareZoneName) {
  const zoneId = await getCloudflareZoneId(zoneName);
  const type = typeValue ? `type=${encodeURIComponent(normalizeDnsType(typeValue))}&` : "";
  const payload = await cloudflareRequest(`/zones/${zoneId}/dns_records?${type}name=${encodeURIComponent(fqdn)}`, {}, zoneName);
  return payload.result?.[0] || null;
}

export async function createCloudflareSubdomain({ label, zoneName, type: typeValue, target: targetValue, proxied: proxiedValue }) {
  const validation = validateSubdomainLabel(label, zoneName);
  if (!validation.valid) throw new Error(validation.message);
  const targetValidation = validateDnsTarget(typeValue, targetValue);
  if (!targetValidation.valid) throw new Error(targetValidation.message);
  const existing = await findCloudflareDnsRecord(validation.fqdn, "", validation.zoneName);
  if (existing) throw new Error("Subdomain sudah digunakan");

  const zoneId = await getCloudflareZoneId(validation.zoneName);
  const payload = await cloudflareRequest(`/zones/${zoneId}/dns_records`, {
    method: "POST",
    body: JSON.stringify({
      type: targetValidation.type,
      name: validation.fqdn,
      content: targetValidation.target,
      ttl: 1,
      proxied: Boolean(proxiedValue)
    })
  }, validation.zoneName);
  return { id: payload.result.id, fqdn: validation.fqdn, label: validation.label, zoneName: validation.zoneName, type: targetValidation.type, target: targetValidation.target, proxied: Boolean(proxiedValue) };
}

export async function deleteCloudflareDnsRecord(recordId, zoneName = env.cloudflareZoneName) {
  if (!recordId) return { skipped: true };
  const zoneId = await getCloudflareZoneId(zoneName);
  try {
    await cloudflareRequest(`/zones/${zoneId}/dns_records/${recordId}`, { method: "DELETE" }, zoneName);
  } catch (error) {
    const message = String(error.message || "").toLowerCase();
    if (error.status === 404 || message.includes("record does not exist")) {
      return { deleted: false, missing: true };
    }
    throw error;
  }
  return { deleted: true };
}
