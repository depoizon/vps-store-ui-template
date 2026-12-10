import { randomInt, randomUUID } from "node:crypto";
import express from "express";
import bcrypt from "bcryptjs";
import rateLimit from "express-rate-limit";

import { env } from "../config/env.js";
import { getDb } from "../db/database.js";
import { validate } from "../middleware/validate.js";
import { adminLoginSchema, loginSchema, registerRequestSchema, registerVerifySchema, requestOtpSchema, verifyOtpSchema } from "../utils/validators.js";
import { sendEmailOtp } from "../services/email.js";
import { signToken } from "../utils/tokens.js";

export const authRouter = express.Router();

const otpLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Terlalu banyak request OTP. Coba lagi dalam 10 menit." }
});

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

function makeOtp() {
  return String(randomInt(100000, 1000000));
}

function makeStartToken() {
  return `reg_${randomUUID().replaceAll("-", "").slice(0, 24)}`;
}

authRouter.post("/request-otp", otpLimiter, validate(requestOtpSchema), async (req, res) => {
  if (!env.emailUser || !env.emailPass) {
    return res.status(503).json({ message: "Pengiriman kode email belum dikonfigurasi." });
  }
  const db = await getDb();
  const email = normalizeEmail(req.body.email);
  const username = email.split("@")[0];

  let user = await db.get("SELECT * FROM users WHERE email = ?", [email]);
  if (!user) {
    const result = await db.run(
      "INSERT INTO users (username, email, role) VALUES (?, ?, 'user')",
      [username, email]
    );
    user = await db.get("SELECT * FROM users WHERE id = ?", [result.lastID]);
  }

  const otp = makeOtp();
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
  await db.run("UPDATE otps SET is_used = 1 WHERE user_id = ? AND is_used = 0", [user.id]);
  await db.run("INSERT INTO otps (user_id, otp_code, expires_at) VALUES (?, ?, ?)", [user.id, otp, expiresAt]);

  await sendEmailOtp(email, otp);
  res.json({ message: "OTP berhasil dikirim ke email", expires_in_minutes: 5 });
});

authRouter.post("/register-request", otpLimiter, validate(registerRequestSchema), async (req, res) => {
  if (!env.botToken || !/^[A-Za-z0-9_]{5,32}$/.test(env.telegramBotUsername)) {
    return res.status(503).json({ message: "Pendaftaran Telegram belum dikonfigurasi." });
  }
  const db = await getDb();
  const email = normalizeEmail(req.body.email);
  const username = email.split("@")[0];
  const passwordHash = await bcrypt.hash(req.body.password, 12);

  let user = await db.get("SELECT * FROM users WHERE email = ?", [email]);
  if (user?.is_verified) {
    return res.status(409).json({ message: "Email sudah terdaftar. Silakan login." });
  }

  if (!user) {
    const result = await db.run(
      "INSERT INTO users (username, email, role, password_hash, is_verified) VALUES (?, ?, 'user', ?, 0)",
      [username, email, passwordHash]
    );
    user = await db.get("SELECT * FROM users WHERE id = ?", [result.lastID]);
  } else {
    await db.run(
      "UPDATE users SET username = ?, password_hash = ?, is_verified = 0 WHERE id = ?",
      [username, passwordHash, user.id]
    );
  }

  const startToken = makeStartToken();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
  await db.run("UPDATE otps SET is_used = 1 WHERE user_id = ? AND is_used = 0", [user.id]);
  await db.run("UPDATE telegram_register_sessions SET is_completed = 1 WHERE user_id = ? AND is_completed = 0", [user.id]);
  await db.run(
    "INSERT INTO telegram_register_sessions (user_id, start_token, expires_at) VALUES (?, ?, ?)",
    [user.id, startToken, expiresAt]
  );

  res.json({
    message: "Data register tersimpan. Buka bot Telegram, tekan Start, lalu masukkan OTP di website.",
    bot_link: `https://t.me/${env.telegramBotUsername}?start=${startToken}`,
    expires_in_minutes: 10
  });
});

authRouter.post("/register-verify", otpLimiter, validate(registerVerifySchema), async (req, res) => {
  const db = await getDb();
  const email = normalizeEmail(req.body.email);
  const user = await db.get("SELECT * FROM users WHERE email = ?", [email]);

  if (!user) return res.status(400).json({ message: "OTP salah atau sudah kedaluwarsa" });

  const otp = await db.get(
    "SELECT * FROM otps WHERE user_id = ? AND otp_code = ? AND is_used = 0 ORDER BY created_at DESC LIMIT 1",
    [user.id, req.body.otp_code]
  );

  if (!otp || new Date(otp.expires_at).getTime() < Date.now()) {
    return res.status(400).json({ message: "OTP salah atau sudah kedaluwarsa" });
  }

  await db.run("UPDATE otps SET is_used = 1 WHERE id = ?", [otp.id]);
  await db.run("UPDATE users SET is_verified = 1 WHERE id = ?", [user.id]);
  await db.run("UPDATE telegram_register_sessions SET is_completed = 1 WHERE user_id = ? AND is_completed = 0", [user.id]);
  const verifiedUser = await db.get("SELECT * FROM users WHERE id = ?", [user.id]);

  res.json({
    message: "Register berhasil",
    token: signToken(verifiedUser),
    user: {
      id: verifiedUser.id,
      username: verifiedUser.username,
      email: verifiedUser.email,
      role: verifiedUser.role,
      telegram_id: verifiedUser.telegram_id,
      telegram_photo_url: verifiedUser.telegram_photo_url
    }
  });
});

authRouter.post("/login", otpLimiter, validate(loginSchema), async (req, res) => {
  const db = await getDb();
  const email = normalizeEmail(req.body.email);
  const user = await db.get("SELECT * FROM users WHERE email = ? AND role = 'user'", [email]);
  if (!user || !user.password_hash) return res.status(401).json({ message: "Email atau password salah" });
  if (user.status !== 'active') return res.status(403).json({ message: "Akun Anda telah dibekukan. Silakan hubungi admin." });
  if (!user.is_verified) return res.status(403).json({ message: "Akun belum diverifikasi. Silakan register ulang dan masukkan OTP Telegram." });

  const ok = await bcrypt.compare(req.body.password, user.password_hash);
  if (!ok) return res.status(401).json({ message: "Email atau password salah" });

  res.json({
    message: "Login berhasil",
    token: signToken(user),
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      telegram_id: user.telegram_id,
      telegram_photo_url: user.telegram_photo_url
    }
  });
});

authRouter.post("/verify-otp", otpLimiter, validate(verifyOtpSchema), async (req, res) => {
  const db = await getDb();
  const email = normalizeEmail(req.body.email);
  const user = await db.get("SELECT * FROM users WHERE email = ?", [email]);

  if (!user) return res.status(400).json({ message: "OTP salah atau sudah kedaluwarsa" });
  if (user.status !== 'active') return res.status(403).json({ message: "Akun Anda telah dibekukan. Silakan hubungi admin." });

  const otp = await db.get(
    "SELECT * FROM otps WHERE user_id = ? AND otp_code = ? AND is_used = 0 ORDER BY created_at DESC LIMIT 1",
    [user.id, req.body.otp_code]
  );

  if (!otp || new Date(otp.expires_at).getTime() < Date.now()) {
    return res.status(400).json({ message: "OTP salah atau sudah kedaluwarsa" });
  }

  await db.run("UPDATE otps SET is_used = 1 WHERE id = ?", [otp.id]);
  const token = signToken(user);
  res.json({
    message: "Login berhasil",
    token,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      telegram_id: user.telegram_id,
      telegram_photo_url: user.telegram_photo_url
    }
  });
});

authRouter.post("/admin-login", otpLimiter, validate(adminLoginSchema), async (req, res) => {
  const db = await getDb();
  const identity = normalizeEmail(req.body.identity);
  const user = await db.get("SELECT * FROM users WHERE role = 'admin' AND (email = ? OR username = ?)", [identity, identity]);
  if (!user || !user.password_hash) return res.status(401).json({ message: "Login admin gagal" });

  const ok = await bcrypt.compare(req.body.password, user.password_hash);
  if (!ok) return res.status(401).json({ message: "Login admin gagal" });

  res.json({
    message: "Login admin berhasil",
    token: signToken(user),
    user: { id: user.id, username: user.username, email: user.email, role: user.role }
  });
});

authRouter.post("/logout", (_req, res) => {
  res.json({ message: "Logout berhasil" });
});
