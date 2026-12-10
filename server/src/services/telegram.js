import { randomInt } from "node:crypto";
import { env } from "../config/env.js";
import { getDb } from "../db/database.js";

export async function sendTelegramOtp(telegramId, otpCode) {
  const text = `Kode OTP register KYYCAA STORE kamu adalah: ${otpCode}. Kode berlaku 5 menit. Jangan berikan kode ini kepada siapa pun.`;

  if (!env.botToken || env.botToken.includes("your_telegram")) {
    console.log(`[DEV TELEGRAM OTP] Telegram ID ${telegramId}: ${text}`);
    return { ok: true, dev: true };
  }

  const response = await fetch(`https://api.telegram.org/bot${env.botToken}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: telegramId, text })
  });

  const payload = await response.json();
  if (!response.ok || !payload.ok) {
    throw new Error(payload.description || "Gagal mengirim OTP Telegram");
  }

  return payload;
}

async function telegramApi(method, body) {
  if (!env.botToken || env.botToken.includes("your_telegram")) return null;

  const response = await fetch(`https://api.telegram.org/bot${env.botToken}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const payload = await response.json();
  if (!response.ok || !payload.ok) {
    throw new Error(payload.description || `Telegram ${method} gagal`);
  }
  return payload.result;
}

function makeDisplayName(from) {
  if (from.username) return from.username;
  return [from.first_name, from.last_name].filter(Boolean).join(" ").trim() || `telegram_${from.id}`;
}

async function handleStartMessage(message) {
  const text = message?.text || "";
  const from = message?.from;
  const chatId = message?.chat?.id;
  if (!from || !chatId || !text.startsWith("/start reg_")) return;

  const startToken = text.split(" ")[1]?.trim();
  if (!startToken) return;

  const db = await getDb();
  const session = await db.get(
    `SELECT s.*, u.email FROM telegram_register_sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.start_token = ? AND s.is_completed = 0
     ORDER BY s.created_at DESC LIMIT 1`,
    [startToken]
  );

  if (!session || new Date(session.expires_at).getTime() < Date.now()) {
    await telegramApi("sendMessage", {
      chat_id: chatId,
      text: "Link register sudah kedaluwarsa. Silakan ulangi register di website KYYCAA STORE."
    });
    return;
  }

  const otp = String(randomInt(100000, 1000000));
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
  const username = makeDisplayName(from);
  await db.run("UPDATE otps SET is_used = 1 WHERE user_id = ? AND is_used = 0", [session.user_id]);
  await db.run("INSERT INTO otps (user_id, otp_code, expires_at) VALUES (?, ?, ?)", [session.user_id, otp, expiresAt]);
  await db.run(
    "UPDATE telegram_register_sessions SET otp_code = ?, expires_at = ? WHERE id = ?",
    [otp, expiresAt, session.id]
  );
  await db.run(
    "UPDATE users SET telegram_id = ?, username = ?, telegram_photo_url = NULL WHERE id = ?",
    [String(from.id), username, session.user_id]
  );

  await telegramApi("sendMessage", {
    chat_id: chatId,
    text: `Kode OTP register KYYCAA STORE kamu adalah: ${otp}. Kode berlaku 5 menit. Jangan berikan kode ini kepada siapa pun.`
  });
}

let pollingStarted = false;
let updateOffset = 0;

export function startTelegramRegisterBot() {
  if (pollingStarted || !env.botToken || env.botToken.includes("your_telegram")) return;
  pollingStarted = true;

  async function poll() {
    try {
      const updates = await telegramApi("getUpdates", {
        offset: updateOffset || undefined,
        timeout: 20,
        allowed_updates: ["message"]
      });

      for (const update of updates || []) {
        updateOffset = update.update_id + 1;
        await handleStartMessage(update.message);
      }
    } catch (error) {
      console.warn("Telegram polling error:", error.message);
      await new Promise((resolve) => setTimeout(resolve, 3000));
    } finally {
      setTimeout(poll, 400);
    }
  }

  poll();
}
