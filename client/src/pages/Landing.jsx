import { ArrowRight, CheckCircle2, Clock, Cpu, Gauge, Database, Globe2, HardDrive, Headphones, LockKeyhole, MailCheck, MapPin, MonitorCog, Network, Rocket, Server, ShieldCheck, WalletCards, Zap } from "lucide-react";
import { Link } from "react-router-dom";
import { useScrollReveal } from "../utils/useScrollReveal.js";

export default function Landing() {
  const features = [
    ["Harga murah", "Bandingkan spesifikasi dan harga yang dimasukkan di katalog.", WalletCards],
    ["Aktif cepat", "Invoice dibuat otomatis dan siap diproses admin menuju status aktif.", Clock],
    ["Support 24 jam", "Bantuan untuk setup awal, OS, panel, dan migrasi ringan.", Headphones],
    ["Performa stabil", "Pilihan lokasi dan resource jelas agar pembeli mudah memilih.", ShieldCheck]
  ];
  const codeLines = [
    "$ deploy regular-512mb --region sgp1",
    "checking stock: available",
    "install ubuntu-24.04-lts --panel ready",
    "invoice generated: pending",
    "server status: fast & stable"
  ];
  const regions = [
    ["Singapore", "SGP1"],
    ["New York", "NYC1 / NYC3"],
    ["Amsterdam", "AMS3"],
    ["Frankfurt", "FRA1"],
    ["San Francisco", "SFO3"],
    ["London", "LON1"],
    ["Toronto", "TOR1"],
    ["Bangalore", "BLR1"],
    ["Sydney", "SYD1"]
  ];
  const packageHighlights = [
    ["Regular", "SSD plan hemat untuk website kecil, bot ringan, dan testing.", "1 vCPU", "512MB - 8GB RAM", "Rp10rb - Rp75rb"],
    ["Premium AMD", "NVMe SSD berbasis AMD vCPU untuk performa lebih responsif.", "1-4 AMD vCPU", "1GB - 8GB RAM", "Rp17rb - Rp85rb"],
    ["Premium Intel", "NVMe SSD berbasis Intel vCPU untuk workload yang butuh performa I/O lebih tinggi.", "1-2 Intel vCPU", "1GB - 8GB RAM", "Rp18rb - Rp90rb"]
  ];
  const osChoices = [
    ["Ubuntu", "24.04 (LTS) x64", "Recommended untuk website, bot, panel hosting"],
    ["Debian", "13 x64", "Server ringan dan stabil"],
    ["Fedora", "43 x64", "Requires an SSH Key"],
    ["Rocky Linux", "10 x64", "Server produksi RHEL-compatible"],
    ["AlmaLinux", "10 x64", "Enterprise Linux dan panel hosting"]
  ];
  const databaseEngines = [
    ["MongoDB", "v8.0", "Document database untuk katalog, profile, chat, session, dan data fleksibel."],
    ["PostgreSQL", "v18", "Relational database kuat untuk transaksi, dashboard, SaaS, dan data terstruktur."],
    ["MySQL", "v8", "Relational database populer untuk CMS, toko online, dan aplikasi web umum."],
    ["Kafka", "v3.8", "Streaming dan event pipeline untuk microservice, queue, dan integrasi data."],
    ["Valkey", "v8", "Key-value cache untuk session, rate limit, queue ringan, dan response cepat."],
    ["OpenSearch", "v2.19", "Search dan analytics untuk log, indexing, pencarian produk, dan data observability."]
  ];
  const databasePlans = [
    ["Basic - Shared CPU", "Regular SSD", "Rp20rb - Rp65rb", "1-2 vCPU, 1-4 GB RAM, storage minimum 15-56 GiB"],
    ["Basic - Premium AMD", "NVMe", "Rp25rb - Rp80rb", "1-2 vCPU, 1-4 GB RAM, storage minimum 20-70 GiB"],
    ["Basic - Premium Intel", "NVMe", "Rp28rb - Rp100rb", "1-2 vCPU, 1-8 GB RAM, storage minimum 25-125 GiB"]
  ];
  const workflow = [
    ["Pilih paket VPS", "Bandingkan Regular SSD, Premium AMD NVMe, atau Premium Intel NVMe."],
    ["Pilih OS dan region", "Tentukan Ubuntu 24.04 LTS, Debian 13, Fedora 43, serta region seperti SGP1, NYC, AMS, FRA, SFO, LON, TOR, BLR, dan SYD."],
    ["Login akun", "Masuk memakai email dan password setelah register diverifikasi Telegram."],
    ["Order diproses admin", "Invoice dibuat otomatis dengan status pending sampai admin aktifkan."]
  ];
  useScrollReveal();

  return (
    <div className="page home-page">
      <section className="hero">
        <div className="hero-copy scroll-reveal">
          <span className="eyebrow"><Zap size={16} /> Cloud server hemat untuk semua kebutuhan</span>
          <h1>VPS Murah, Cepat, dan Siap Pakai</h1>
          <p>Belanja VPS dan database cluster online dengan harga rupiah murah, pilihan Regular SSD, Premium AMD NVMe, Premium Intel NVMe, OS populer, region global, serta dashboard pesanan yang mudah dipahami.</p>
          <div className="hero-actions">
            <Link className="primary-btn big" to="/products">Lihat Produk <ArrowRight size={18} /></Link>
            <Link className="ghost-btn big" to="/login">Login / Register</Link>
          </div>
          <div className="hero-metrics">
            <span><Gauge size={18} /> Dashboard pesanan</span>
            <span><Globe2 size={18} /> Pilihan region</span>
            <span><ShieldCheck size={18} /> Status layanan</span>
          </div>
        </div>

        <div className="cloud-hero-visual scroll-reveal delay-200" aria-hidden="true">
          <div className="code-window hero-code-only">
            <div className="editor-bar">
              <div className="traffic"><span /><span /><span /></div>
              <strong><Server size={17} /> Contoh provisioning</strong>
            </div>
            <div className="typing-code">
              {codeLines.map((line, index) => <span style={{ "--delay": `${index * 0.75}s` }} key={line}>{line}</span>)}
              <i />
            </div>
          </div>
        </div>
      </section>
      <section className="feature-grid">
        {features.map(([title, text, Icon], index) => (
          <article className={`feature-card scroll-reveal delay-${index * 100}`} key={title}>
            <Icon size={24} />
            <h3>{title}</h3>
            <p>{text}</p>
          </article>
        ))}
      </section>

      <section className="home-section split-section scroll-reveal">
        <div className="section-copy">
          <p className="eyebrow"><Server size={16} /> Tentang VPS Murah Store</p>
          <h2>Server virtual yang siap dipakai untuk website, bot, panel, dan aplikasi online.</h2>
          <p>VPS memberi resource server pribadi seperti CPU, RAM, storage, bandwidth, dan sistem operasi sendiri. Dibanding shared hosting, VPS lebih fleksibel karena Anda bisa mengatur stack, panel, database, bot, worker, firewall, sampai remote desktop sesuai kebutuhan.</p>
          <p>Di KYYCAA STORE, pembeli bisa memilih tipe CPU Regular, Premium AMD, atau Premium Intel, menentukan region server, memilih OS, lalu memantau status pesanan dari dashboard.</p>
        </div>
        <div className="vps-blueprint">
          <div className="blueprint-node core"><Cpu size={28} /><strong>CPU</strong><span>Regular / AMD / Intel</span></div>
          <div className="blueprint-node ram"><Database size={28} /><strong>RAM</strong><span>512MB - 32GB</span></div>
          <div className="blueprint-node disk"><HardDrive size={28} /><strong>SSD</strong><span>SSD / NVMe SSD</span></div>
          <div className="blueprint-node net"><Network size={28} /><strong>10Gb/s</strong><span>Network</span></div>
          <div className="blueprint-line a" />
          <div className="blueprint-line b" />
        </div>
      </section>

      <section className="home-section scroll-reveal">
        <div className="section-head wide">
          <p className="eyebrow"><Cpu size={16} /> Pilihan Paket VPS</p>
          <h2>CPU option dan plan dibuat jelas seperti cloud provider modern.</h2>
          <p>Pilih Regular untuk harga paling hemat, Premium AMD untuk NVMe SSD berbasis AMD, atau Premium Intel untuk NVMe SSD berbasis Intel. Semua harga memakai rupiah mulai Rp10.000 sampai Rp100.000.</p>
        </div>
        <div className="package-showcase">
          {packageHighlights.map(([name, desc, cpu, ram, price]) => (
            <article className="package-tile" key={name}>
              <div className="package-top">
                <span>{name.includes("AMD") ? "AMD" : "Intel"}</span>
                <strong>{price}<small>/bulan</small></strong>
              </div>
              <h3>{name}</h3>
              <p>{desc}</p>
              <div className="mini-specs"><span>{cpu}</span><span>{ram}</span><span>{name === "Regular" ? "SSD" : "NVMe SSD"}</span></div>
            </article>
          ))}
        </div>
      </section>


      <section className="home-section scroll-reveal">
        <div className="section-head wide">
          <p className="eyebrow"><Globe2 size={16} /> Region Server</p>
          <h2>Referensi lokasi yang bisa dicantumkan di katalog.</h2>
        </div>
        <div className="region-map">
          {regions.map(([country, code], index) => (
            <article className="region-card" style={{ "--delay": `${index * 0.2}s` }} key={country}>
              <MapPin size={22} />
              <div><h3>{country}</h3><p>{code}</p></div>

            </article>
          ))}
        </div>
      </section>

      <section className="home-section scroll-reveal">
        <div className="section-head wide">
          <p className="eyebrow"><Database size={16} /> Database Cluster</p>
          <h2>Tambahkan database managed untuk aplikasi yang butuh penyimpanan data serius.</h2>
          <p>Database cluster cocok ketika aplikasi sudah membutuhkan engine khusus, backup lebih terstruktur, performa disk yang jelas, dan pemisahan antara server aplikasi dengan server data. Produk database dipisahkan dari VPS agar pembeli tidak bingung saat memilih.</p>
        </div>
        <div className="database-engine-grid">
          {databaseEngines.map(([name, version, usage]) => (
            <article className="database-engine-card" key={name}>
              <span>{name.slice(0, 2)}</span>
              <h3>{name}</h3>
              <p>{version}</p>
              <small>{usage}</small>
            </article>
          ))}
        </div>
        <div className="database-plan-grid">
          {databasePlans.map(([name, disk, price, spec]) => (
            <article className="database-plan-card" key={name}>
              <h3>{name}</h3>
              <p>{disk}</p>
              <strong>{price}</strong>
              <small>{spec}</small>
            </article>
          ))}
        </div>
      </section>

      <section className="home-section split-section reverse scroll-reveal">
        <div className="workflow-panel">
          {workflow.map(([title, text], index) => (
            <div className="workflow-step" key={title}>
              <strong>{String(index + 1).padStart(2, "0")}</strong>
              <div><h3>{title}</h3><p>{text}</p></div>
            </div>
          ))}
        </div>
        <div className="section-copy">
          <p className="eyebrow"><Rocket size={16} /> Alur Order</p>
          <h2>Dari pilih paket sampai invoice dibuat, semua dibuat mudah untuk pengguna awam.</h2>
          <p>Form order memaksa pilihan penting seperti produk VPS, OS, lokasi server, dan durasi langganan agar tidak ada pesanan yang kurang data. Status pesanan dapat dipantau dari dashboard user dan diperbarui dari dashboard admin.</p>
          <div className="secure-note"><LockKeyhole size={20} /> Login email/password, verifikasi register via OTP Telegram, JWT, validasi input, rate limit OTP, dan role admin sudah disiapkan di backend.</div>
        </div>
      </section>

      <section className="home-section scroll-reveal">
        <div className="section-head wide">
          <p className="eyebrow"><MonitorCog size={16} /> Sistem Operasi</p>
          <h2>Pilih OS berdasarkan kebutuhan, bukan sekadar nama.</h2>
        </div>
        <div className="os-showcase">
          {osChoices.map(([name, version, usage]) => (
            <article className="os-mini-card" key={name}>
              <span>{name.slice(0, 2)}</span>
              <h3>{name}</h3>
              <p>{version}</p>
              <small>{usage}</small>
            </article>
          ))}
        </div>
      </section>

      <section className="home-section final-cta scroll-reveal">
        <div>
          <p className="eyebrow"><MailCheck size={16} /> Siap Order</p>
          <h2>Lihat paket VPS dan database yang tersedia.</h2>
          <p>Lihat semua paket, pilih tab VPS atau Database, bandingkan spesifikasi, lalu buat order pertama Anda.</p>
        </div>
        <Link className="primary-btn big" to="/products">Lihat Produk VPS <ArrowRight size={18} /></Link>
      </section>
    </div>
  );
}
