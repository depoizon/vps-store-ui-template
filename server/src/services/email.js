import nodemailer from "nodemailer";
import { env } from "../config/env.js";

export async function sendEmailOtp(email, otpCode) {
  const subject = "Kode OTP Login KYYCAA STORE";
  const text = `Kode OTP login Anda adalah: ${otpCode}
Kode ini berlaku selama 5 menit.
Jangan berikan kode ini kepada siapa pun.`;

  if (!env.emailUser || !env.emailPass) throw new Error("SMTP belum dikonfigurasi.");

  const transporter = nodemailer.createTransport({
    host: env.emailHost,
    port: env.emailPort,
    secure: env.emailSecure,
    auth: {
      user: env.emailUser,
      pass: env.emailPass
    }
  });

  await transporter.sendMail({
    from: `"KYYCAA STORE" <${env.emailUser}>`,
    to: email,
    subject,
    text
  });

  return { ok: true };
}
