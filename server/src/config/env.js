import dotenv from "dotenv";

dotenv.config();

export const env = {
  telegramBotUsername: process.env.TELEGRAM_BOT_USERNAME || "",
  seedCatalog: process.env.SEED_CATALOG === "true",
  emailUser: process.env.EMAIL_USER || "",
  emailPass: process.env.EMAIL_PASS || "",
  emailHost: process.env.EMAIL_HOST || "smtp.gmail.com",
  emailPort: Number(process.env.EMAIL_PORT || 587),
  emailSecure: String(process.env.EMAIL_SECURE || "false") === "true",
  botToken: process.env.BOT_TOKEN || "",
  jwtSecret: process.env.JWT_SECRET || "",
  databaseUrl: process.env.DATABASE_URL || "./data/vps-store.sqlite",
  port: Number(process.env.PORT || 5000),
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  adminUsername: process.env.ADMIN_USERNAME || "admin",
  adminEmail: process.env.ADMIN_EMAIL || "",
  adminPassword: process.env.ADMIN_PASSWORD || "",
  pterodactylUrl: process.env.PTERODACTYL_URL || "",
  pterodactylApiKey: process.env.PTERODACTYL_API_KEY || "",
  pterodactylLocationId: Number(process.env.PTERODACTYL_LOCATION_ID || 0),
  pterodactylNestId: Number(process.env.PTERODACTYL_NEST_ID || 0),
  pterodactylEggId: Number(process.env.PTERODACTYL_EGG_ID || 0),
  pterodactylAllocationId: Number(process.env.PTERODACTYL_ALLOCATION_ID || 0),
  pterodactylDockerImage: process.env.PTERODACTYL_DOCKER_IMAGE || "",
  pterodactylStartup: process.env.PTERODACTYL_STARTUP || "",
  pterodactylEnvironment: process.env.PTERODACTYL_ENVIRONMENT || "{}",
  pterodactylDiskMb: Number(process.env.PTERODACTYL_DISK_MB || 10240),
  pterodactylDatabases: Number(process.env.PTERODACTYL_DATABASES || 0),
  pterodactylBackups: Number(process.env.PTERODACTYL_BACKUPS || 1),
  pterodactylAllocations: Number(process.env.PTERODACTYL_ALLOCATIONS || 1),
  cloudflareApiToken: process.env.CLOUDFLARE_API_TOKEN || "",
  cloudflareAuthEmail: process.env.CLOUDFLARE_AUTH_EMAIL || process.env.ADMIN_EMAIL || "",
  cloudflareGlobalApiKey: process.env.CLOUDFLARE_GLOBAL_API_KEY || "",
  cloudflareZoneId: process.env.CLOUDFLARE_ZONE_ID || "",
  cloudflareZoneName: process.env.CLOUDFLARE_ZONE_NAME || "",
  cloudflareDnsType: process.env.CLOUDFLARE_DNS_TYPE || "A",
  cloudflareDnsTarget: process.env.CLOUDFLARE_DNS_TARGET || "",
  cloudflareProxied: String(process.env.CLOUDFLARE_PROXIED || "true") === "true",
  cloudflareSecondaryApiToken: process.env.CLOUDFLARE_SECONDARY_API_TOKEN || "",
  cloudflareSecondaryZoneId: process.env.CLOUDFLARE_SECONDARY_ZONE_ID || "",
  cloudflareSecondaryZoneName: process.env.CLOUDFLARE_SECONDARY_ZONE_NAME || "",
  isProduction: process.env.NODE_ENV === "production"
};

if (env.jwtSecret.length < 32) throw new Error("JWT_SECRET wajib berisi minimal 32 karakter.");
if (!env.adminEmail || env.adminPassword.length < 12) {
  throw new Error("Isi ADMIN_EMAIL dan ADMIN_PASSWORD dengan minimal 12 karakter.");
}
