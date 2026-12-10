import { useEffect, useState } from "react";
import { Database, Filter, Globe2, Search } from "lucide-react";
import ProductCard from "../components/ProductCard.jsx";
import GlassSelect from "../components/GlassSelect.jsx";
import SkeletonGrid from "../components/Skeleton.jsx";
import { api } from "../services/api.js";
import { useScrollReveal } from "../utils/useScrollReveal.js";

export default function Products() {
  const [products, setProducts] = useState([]);
  const [filters, setFilters] = useState({ locations: [], rams: [], processors: [] });
  const [query, setQuery] = useState({ search: "", location: "", ram: "", processor: "", category: "vps", sort: "price_asc", minPrice: "", maxPrice: "" });
  const [loading, setLoading] = useState(true);
  const databaseEngines = [
    ["MongoDB", "v8.0"],
    ["PostgreSQL", "v18"],
    ["MySQL", "v8"],
    ["Kafka", "v3.8"],
    ["Valkey", "v8"],
    ["OpenSearch", "v2.19"]
  ];
  const cpuOptions = [
    ["Regular", "Disk Type: SSD"],
    ["Premium AMD", "Disk Type: NVMe SSD"],
    ["Premium Intel", "Disk Type: NVMe SSD"]
  ];

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      const params = new URLSearchParams(Object.entries(query).filter(([, value]) => value));
      try {
        const res = await api(`/products?${params}`);
        setProducts(res.products);
        setFilters(res.filters);
      } finally {
        setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [query]);

  useScrollReveal([products, query, loading]);

  return (
    <div className="page">
      <section className="section-head scroll-reveal">
        <p className="eyebrow"><Filter size={16} /> Katalog VPS, Database, Panel & Subdomain</p>
        <h1>Pilih paket layanan digital</h1>
        <p>Pilih tab produk agar katalog tidak bercampur. Subdomain custom dibuat otomatis setelah pembayaran dikonfirmasi admin.</p>
      </section>
      <div className="product-category-tabs scroll-reveal delay-100">
        <button className={query.category === "vps" ? "active" : ""} onClick={() => setQuery({ ...query, category: "vps", processor: "", ram: "", search: "" })}>Produk VPS</button>
        <button className={query.category === "database" ? "active" : ""} onClick={() => setQuery({ ...query, category: "database", processor: "", ram: "", search: "" })}>Produk Database</button>
        <button className={query.category === "panel" ? "active" : ""} onClick={() => setQuery({ ...query, category: "panel", processor: "", ram: "", search: "" })}>Panel Pterodactyl</button>
        <button className={query.category === "subdomain" ? "active" : ""} onClick={() => setQuery({ ...query, category: "subdomain", processor: "", ram: "", search: "" })}>Subdomain</button>
      </div>
      {query.category === "vps" ? (
        <div className="cpu-option-strip scroll-reveal delay-200">
          {cpuOptions.map(([name, disk]) => (
            <button className={query.processor === name ? "active" : ""} key={name} onClick={() => setQuery({ ...query, processor: query.processor === name ? "" : name })}>
              <b>{name}</b><small>{disk}</small>
            </button>
          ))}
        </div>
      ) : query.category === "database" ? (
        <div className="database-engine-strip scroll-reveal delay-200">
          {databaseEngines.map(([name, version]) => (
            <button className={query.search === name ? "active" : ""} key={name} onClick={() => setQuery({ ...query, search: query.search === name ? "" : name })}>
              <Database size={18} /><b>{name}</b><small>{version}</small>
            </button>
          ))}
        </div>
      ) : query.category === "subdomain" ? (
        <div className="subdomain-strip scroll-reveal delay-200">
          <Globe2 size={19} />
          <div>
            <b>Custom subdomain multi-domain</b>
            <small>Pembeli bebas memilih nama subdomain. Pilih kartu domain lalu sistem mengecek ketersediaan sebelum order.</small>
          </div>
        </div>
      ) : null}
      <div className={`filters scroll-reveal delay-300 ${query.category === "subdomain" ? "compact-filters" : ""}`}>
        <label className="search-box"><Search size={17} /><input value={query.search} onChange={(e) => setQuery({ ...query, search: e.target.value })} placeholder={query.category === "vps" ? "Cari produk VPS" : query.category === "subdomain" ? "Cari produk subdomain" : "Cari produk database"} /></label>
        {query.category !== "subdomain" ? <GlassSelect value={query.location} onChange={(value) => setQuery({ ...query, location: value })} placeholder="Semua lokasi" options={filters.locations.map((item) => ({ value: item, label: item }))} /> : null}
        {query.category !== "subdomain" ? <GlassSelect value={query.ram} onChange={(value) => setQuery({ ...query, ram: value })} placeholder="Semua RAM" options={filters.rams.map((item) => ({ value: item, label: item }))} /> : null}
        {query.category !== "subdomain" ? <GlassSelect value={query.processor} onChange={(value) => setQuery({ ...query, processor: value })} placeholder="Semua processor" options={filters.processors.map((item) => ({ value: item, label: item }))} /> : null}
        <GlassSelect value={query.sort} onChange={(value) => setQuery({ ...query, sort: value || "price_asc" })} placeholder="Urutkan" options={[{ value: "price_asc", label: "Termurah" }, { value: "price_desc", label: "Termahal" }]} />
      </div>
      {loading ? <SkeletonGrid /> : <div className="products-grid">{products.map((product) => <ProductCard product={product} key={product.id} />)}</div>}
    </div>
  );
}
