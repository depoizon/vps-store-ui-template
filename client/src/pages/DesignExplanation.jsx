import { CheckCircle2, CreditCard, Github, LayoutDashboard, MessageCircle, PackageSearch, QrCode, ShieldCheck, ShoppingCart, Upload, UserRound } from "lucide-react";
import { Link } from "react-router-dom";
import { useScrollReveal } from "../utils/useScrollReveal.js";

export default function DesignExplanation() {
  const orderSteps = [
    ["01", PackageSearch, "Pilih produk", "Buka halaman Produk, lalu pilih kategori VPS, Database, atau Panel Pterodactyl. Gunakan filter lokasi, RAM, processor, dan urutan harga agar paket yang dicari lebih cepat ditemukan."],
    ["02", ShoppingCart, "Buka detail paket", "Tekan Pesan Sekarang pada produk yang dipilih. Di halaman detail, baca spesifikasi, stok, harga, dan deskripsi produk sebelum lanjut membuat pesanan."],
    ["03", UserRound, "Login atau daftar akun", "Jika belum login, website akan mengarahkan ke halaman Login. Buat akun dengan email dan password, lalu selesaikan verifikasi OTP Telegram sesuai instruksi."],
    ["04", CheckCircle2, "Isi pilihan order", "Untuk VPS, pilih sistem operasi, lokasi server, dan durasi langganan. Untuk Panel Pterodactyl, cukup pilih durasi yang tersedia."],
    ["05", QrCode, "Bayar sesuai invoice", "Setelah order dibuat, buka Dashboard. Scan QRIS dan bayar sesuai total invoice yang tampil pada riwayat pesanan."],
    ["06", Upload, "Upload bukti pembayaran", "Pilih foto bukti transfer, lalu tekan Kirim Bukti Pembayaran. Status pesanan akan masuk proses dan chat admin terbuka otomatis."],
    ["07", MessageCircle, "Pantau chat admin", "Gunakan tombol Buka Chat Admin untuk mengirim pesan, menanyakan proses, atau menerima informasi layanan dari admin."],
    ["08", LayoutDashboard, "Cek detail layanan", "Jika layanan sudah aktif, detail seperti panel/IP, username, dan password akan tampil di Dashboard serta dikirim melalui chat order."]
  ];

  const importantNotes = [
    "Pastikan nominal pembayaran sama dengan total invoice.",
    "Upload bukti pembayaran yang jelas agar admin mudah melakukan pengecekan.",
    "Simpan username dan password layanan dengan aman.",
    "Jika ada kendala, gunakan chat pada order yang sama agar percakapan tidak tercampur."
  ];

  useScrollReveal();

  return (
    <div className="page design-page">
      <section className="design-hero scroll-reveal">
        <p className="eyebrow"><ShoppingCart size={16} /> Panduan Pesanan</p>
        <h1>Cara melakukan pesanan di KYYCAA STORE</h1>
        <p>Ikuti langkah di bawah ini untuk memilih produk, membuat order, membayar invoice, mengupload bukti pembayaran, dan menerima detail layanan dari dashboard.</p>
        <div className="hero-actions">
          <Link className="primary-btn" to="/products"><PackageSearch size={17} /> Lihat Produk</Link>
          <Link className="ghost-btn" to="/login"><UserRound size={17} /> Login Akun</Link>
          <a className="ghost-btn" href="https://github.com/depoizon" target="_blank" rel="noreferrer"><Github size={17} /> GitHub</a>
        </div>
      </section>

      <section className="slide-card scroll-reveal delay-100">
        <div className="slide-number">01</div>
        <div>
          <p className="eyebrow"><ShieldCheck size={16} /> Alur Utama</p>
          <h2>Mulai dari pilih produk sampai layanan aktif</h2>
          <div className="reason-grid">
            {orderSteps.slice(0, 4).map(([number, Icon, title, text]) => (
              <article key={title}>
                <Icon size={19} />
                <h3>{number}. {title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="slide-card scroll-reveal delay-200">
        <div className="slide-number">02</div>
        <div>
          <p className="eyebrow"><CreditCard size={16} /> Pembayaran</p>
          <h2>Bayar invoice dan kirim bukti transfer</h2>
          <div className="reason-grid">
            {orderSteps.slice(4).map(([number, Icon, title, text]) => (
              <article key={title}>
                <Icon size={19} />
                <h3>{number}. {title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="slide-card conclusion-slide scroll-reveal delay-300">
        <div className="slide-number">03</div>
        <div>
          <p className="eyebrow"><CheckCircle2 size={16} /> Catatan Penting</p>
          <h2>Hal yang perlu diperhatikan sebelum dan sesudah order</h2>
          <div className="hci-list">
            {importantNotes.map((item) => <span key={item}><CheckCircle2 size={17} /> {item}</span>)}
            <a className="github-note" href="https://github.com/depoizon" target="_blank" rel="noreferrer"><Github size={17} /> GitHub depoizon: github.com/depoizon</a>
          </div>
        </div>
      </section>
    </div>
  );
}
