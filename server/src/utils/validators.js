import { z } from "zod";

export const requestOtpSchema = z.object({
  email: z.string().trim().min(1, "Email wajib diisi").email("Format email tidak valid")
});

export const verifyOtpSchema = z.object({
  email: z.string().trim().min(1, "Email wajib diisi").email("Format email tidak valid"),
  otp_code: z.string().trim().regex(/^[0-9]{6}$/, "OTP harus 6 digit")
});

export const adminLoginSchema = z.object({
  identity: z.string().trim().min(2),
  password: z.string().min(6)
});

export const loginSchema = z.object({
  email: z.string().trim().min(1, "Email wajib diisi").email("Format email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter")
});

export const registerRequestSchema = z.object({
  email: z.string().trim().min(1, "Email wajib diisi").email("Format email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter")
});

export const registerVerifySchema = z.object({
  email: z.string().trim().min(1, "Email wajib diisi").email("Format email tidak valid"),
  otp_code: z.string().trim().regex(/^[0-9]{6}$/, "OTP harus 6 digit")
});

export const productSchema = z.object({
  name: z.string().trim().min(2),
  processor_type: z.enum(["Regular", "Premium AMD", "Premium Intel", "Database Regular", "Database Premium AMD", "Database Premium Intel", "Database Engine", "Pterodactyl Panel", "Subdomain Cloudflare"]),
  description: z.string().trim().min(5),
  cpu: z.string().trim().min(1),
  ram: z.string().trim().min(1),
  storage: z.string().trim().min(1),
  bandwidth: z.string().trim().min(1),
  location: z.string().trim().min(1),
  billing_options: z.string().trim().min(3, "Durasi wajib diisi, contoh: 1 bulan, 2 bulan, 3 bulan"),
  price: z.coerce.number().int().positive(),
  stock: z.coerce.number().int().min(0),
  status: z.enum(["active", "inactive"]).default("active")
});

export const osSchema = z.object({
  name: z.string().trim().min(2),
  version: z.string().trim().min(1),
  recommended: z.string().trim().min(2),
  status_text: z.string().trim().min(2),
  is_available: z.coerce.boolean().default(true)
});

export const orderSchema = z.object({
  product_id: z.coerce.number().int().positive(),
  operating_system: z.string().trim().min(1, "Pilih sistem operasi terlebih dahulu"),
  server_location: z.string().trim().min(1, "Pilih lokasi server terlebih dahulu"),
  billing_duration: z.string().trim().min(1, "Pilih durasi langganan terlebih dahulu"),
  subdomain_name: z.string().trim().optional().default(""),
  subdomain_dns_type: z.string().trim().optional().default("A"),
  subdomain_target: z.string().trim().optional().default(""),
  subdomain_proxied: z.coerce.boolean().optional().default(true)
});
