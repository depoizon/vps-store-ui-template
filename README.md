# KYYCAA Store

Template toko VPS dari kode sumber React, Express, dan SQLite yang dipakai proyek KYYCAA Store. Termasuk beranda, katalog, detail paket, pesanan, unggah bukti pembayaran, dan dashboard admin. Basis data baru dimulai tanpa akun pelanggan, pesanan, pembayaran, atau produk.

![Beranda KYYCAA Store dari aplikasi yang berjalan](docs/preview.webp)

[Lihat tampilan ponsel](docs/mobile.webp)

## Jalankan di komputer sendiri

Gunakan Node.js 20.17+ dan npm. Klon repo ini dan buka dua terminal dari folder hasil klon.

**Terminal server**

1. Masuk ke `server` dan jalankan `npm ci`.
2. Salin `.env.example` menjadi `.env`. Isi `ADMIN_EMAIL` dengan alamat yang akan kamu pakai, `ADMIN_PASSWORD` dengan sandi pilihan minimal 12 karakter, dan `JWT_SECRET` dengan nilai acak minimal 32 karakter. Contoh perintah pembuat rahasia: `node -p "require('node:crypto').randomBytes(32).toString('hex')"`.
3. Jalankan `npm start`. Cek [status API](http://localhost:5000/api/health). SQLite dibuat saat server dimulai.

**Terminal frontend**

1. Masuk ke `client` dan jalankan `npm ci`.
2. Jalankan `npm run dev` dan buka [http://localhost:5173](http://localhost:5173).
3. Buka [halaman login admin](http://localhost:5173/admin-login). Masuk dengan alamat email dan sandi yang kamu atur, lalu isi produk dari dashboard admin. Untuk melihat katalog contoh bawaan source, fitur opsional `SEED_CATALOG=true` dapat diaktifkan di server. Nilai tersebut adalah contoh dan tidak merepresentasikan stok atau layanan aktif.

## Integrasi opsional

| Fitur | Pengaturan |
| --- | --- |
| Pendaftaran pelanggan | Isi `BOT_TOKEN` dan `TELEGRAM_BOT_USERNAME` di `server/.env` dengan bot Telegram milikmu. |
| OTP email | Isi konfigurasi `EMAIL_*` dengan akun SMTP milikmu. |
| Pembayaran manual | Salin `client/.env.example` menjadi `client/.env`. Isi `VITE_QRIS_IMAGE` dengan URL QRIS milikmu. Pelanggan mengirim bukti dan admin memeriksa sebelum mengaktifkan pesanan. |
| Provisioning | Gunakan pengaturan `PTERODACTYL_*` dan `CLOUDFLARE_*` hanya jika kamu mengelola panel dan zona DNS sendiri. |
| Alamat API | Bila port berubah, sesuaikan `VITE_API_URL` dan `CLIENT_URL` menurut origin yang dipakai. |

Lihat `server/src/config/env.js` untuk daftar tiap opsi. Simpan konfigurasi lokal di `.env`, dan jangan menaruh token di variabel yang berawalan `VITE_`.

Jalankan `npm run build` di folder `client` untuk membuat frontend statis di `client/dist`. Build frontend tetap memerlukan layanan Express untuk akun, katalog, dan pesanan. Contoh ini dijalankan pada loopback.
