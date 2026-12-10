import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { CalendarDays, Globe2, MapPin, SearchCheck, ShoppingCart } from "lucide-react";
import OsPicker from "../components/OsPicker.jsx";
import GlassSelect from "../components/GlassSelect.jsx";
import Spinner from "../components/Spinner.jsx";
import Toast from "../components/Toast.jsx";
import { api, getUser, rupiah } from "../services/api.js";
import { useScrollReveal } from "../utils/useScrollReveal.js";

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [systems, setSystems] = useState([]);
  const [form, setForm] = useState({
    operating_system: "",
    server_location: "",
    billing_duration: "",
    subdomain_name: "",
    subdomain_dns_type: "A",
    subdomain_target: "",
    subdomain_proxied: true
  });
  const [errors, setErrors] = useState({});
  const [subdomainStatus, setSubdomainStatus] = useState(null);
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [ordering, setOrdering] = useState(false);
  const locations = useMemo(() => product ? [
    product.location,
    "New York NYC1",
    "New York NYC3",
    "Amsterdam AMS3",
    "San Francisco SFO3",
    "Singapore SGP1",
    "London LON1",
    "Frankfurt FRA1",
    "Toronto TOR1",
    "Bangalore BLR1",
    "Sydney SYD1"
  ].filter((item, index, arr) => arr.indexOf(item) === index) : [], [product]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [p, os] = await Promise.all([api(`/products/${id}`), api("/operating-systems")]);
        setProduct(p.product);
        setSystems(os.operatingSystems);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  useScrollReveal([product, systems, loading]);

  async function order() {
    const isPanelProduct = product?.product_type === "panel";
    const isSubdomainProduct = product?.product_type === "subdomain";
    const nextErrors = {};
    if (!isPanelProduct && !isSubdomainProduct && !form.operating_system) nextErrors.operating_system = "Pilih sistem operasi terlebih dahulu";
    if (!isPanelProduct && !isSubdomainProduct && !form.server_location) nextErrors.server_location = "Pilih lokasi server terlebih dahulu";
    if (isSubdomainProduct && !form.subdomain_name.trim()) nextErrors.subdomain_name = "Isi nama subdomain terlebih dahulu";
    if (isSubdomainProduct && !form.subdomain_target.trim()) nextErrors.subdomain_target = "Isi target DNS terlebih dahulu";
    if (!form.billing_duration) nextErrors.billing_duration = "Pilih durasi langganan terlebih dahulu";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    if (!getUser()) {
      navigate("/login");
      return;
    }

    setOrdering(true);
    try {
      const res = await api("/orders", {
        method: "POST",
        body: {
          product_id: Number(id),
          ...form,
          operating_system: isPanelProduct ? "Pterodactyl Panel" : isSubdomainProduct ? "Cloudflare DNS" : form.operating_system,
          server_location: isPanelProduct ? "Panel Otomatis" : isSubdomainProduct ? subdomainZone : form.server_location
        }
      });
      setToast({ type: "success", message: res.message });
      setTimeout(() => navigate("/dashboard"), 800);
    } catch (error) {
      setToast({ type: "error", message: error.message });
    } finally {
      setOrdering(false);
    }
  }

  if (loading) return <div className="page center"><Spinner label="Memuat detail produk" /></div>;
  if (!product) return null;
  const isPanelProduct = product.product_type === "panel";
  const isSubdomainProduct = product.product_type === "subdomain";
  const subdomainZone = isSubdomainProduct ? product.location : "";
  const billingOptions = String(product.billing_options || "1 bulan, 2 bulan, 3 bulan, 6 bulan, 12 bulan")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const selectedMonths = Number(form.billing_duration.replace(/\D/g, "")) || 1;
  const totalPrice = product.price * selectedMonths;
  const panelBillingNote = form.billing_duration === "Permanent"
    ? `Permanent. Bayaran bulanan/perpanjangan mengikuti harga beli panel: ${rupiah(product.price)} per bulan.`
    : form.billing_duration === "1 bulan"
      ? `Bayaran bulan ini: ${rupiah(product.price)}. Perpanjangan bulan berikutnya juga ${rupiah(product.price)} per bulan.`
      : "Pilih durasi untuk melihat keterangan pembayaran panel.";
  const subdomainFqdn = form.subdomain_name.trim()
    ? `${form.subdomain_name.trim().toLowerCase()}.${subdomainZone}`
    : `namaanda.${subdomainZone || "domainanda.com"}`;
  const subdomainTargetPlaceholder = form.subdomain_dns_type === "CNAME"
    ? "contoh: targetdomain.com"
    : form.subdomain_dns_type === "AAAA"
      ? "contoh: 2001:db8::1"
      : "contoh: 123.45.67.89";

  async function checkSubdomain() {
    const name = form.subdomain_name.trim();
    if (!name) {
      setErrors({ ...errors, subdomain_name: "Isi nama subdomain terlebih dahulu" });
      setSubdomainStatus(null);
      return;
    }
    setSubdomainStatus({ loading: true, message: "Mengecek subdomain..." });
    try {
      const res = await api(`/products/subdomains/check?name=${encodeURIComponent(name)}&product_id=${encodeURIComponent(id)}`);
      setSubdomainStatus(res);
      if (!res.available) setErrors({ ...errors, subdomain_name: res.message });
      else setErrors({ ...errors, subdomain_name: "" });
    } catch (error) {
      setSubdomainStatus({ available: false, message: error.message });
      setErrors({ ...errors, subdomain_name: error.message });
    }
  }

  return (
    <div className="page detail-page">
      <Toast toast={toast} onClose={() => setToast(null)} />
      <section className="detail-hero scroll-reveal">
        <div>
          <p className="eyebrow">{isPanelProduct ? "Detail Panel Pterodactyl" : isSubdomainProduct ? "Detail Subdomain Cloudflare" : "Detail Paket VPS"}</p>
          <h1>{product.name}</h1>
          <p>{product.description}</p>
          <div className="detail-specs">
            <span>{product.processor_type}</span><span>{product.cpu}</span><span>{product.ram}</span><span>{product.storage}</span><span>{product.bandwidth}</span>
          </div>
        </div>
        <div className="price-box">
          <span className={`badge ${product.stock > 0 ? "ok" : "danger"}`}>{product.stock > 0 ? `${product.stock} stok tersedia` : "Stok habis"}</span>
          <strong>{rupiah(product.price)}<small>/bulan</small></strong>
        </div>
      </section>

      {!isPanelProduct && !isSubdomainProduct ? (
        <div className="scroll-reveal delay-100">
          <OsPicker systems={systems} selected={form.operating_system} onSelect={(value) => { setForm({ ...form, operating_system: value }); setErrors({ ...errors, operating_system: "" }); }} error={errors.operating_system} />
        </div>
      ) : null}

      <section className="order-panel scroll-reveal delay-200">
        {isSubdomainProduct ? (
          <div className="subdomain-order-field">
            <label><Globe2 size={16} /> Nama Subdomain</label>
            <div className={`subdomain-input ${errors.subdomain_name ? "invalid" : ""}`}>
              <input
                value={form.subdomain_name}
                onChange={(e) => {
                  setForm({ ...form, subdomain_name: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") });
                  setErrors({ ...errors, subdomain_name: "" });
                  setSubdomainStatus(null);
                }}
                onBlur={checkSubdomain}
                placeholder="namaanda"
              />
              <span>.{subdomainZone}</span>
              <button type="button" onClick={checkSubdomain}><SearchCheck size={16} /> Cek</button>
            </div>
            {errors.subdomain_name ? <p className="error-text">{errors.subdomain_name}</p> : null}
            {subdomainStatus ? <p className={`subdomain-status ${subdomainStatus.available ? "available" : "unavailable"}`}>{subdomainStatus.message}</p> : null}
          </div>
        ) : null}
        {isSubdomainProduct ? (
          <div className="dns-settings-field">
            <label><Globe2 size={16} /> Setting DNS</label>
            <div className="dns-settings-grid">
              <GlassSelect
                value={form.subdomain_dns_type}
                onChange={(value) => {
                  setForm({ ...form, subdomain_dns_type: value || "A", subdomain_target: "" });
                  setErrors({ ...errors, subdomain_target: "" });
                }}
                options={[
                  { value: "A", label: "A - IPv4" },
                  { value: "AAAA", label: "AAAA - IPv6" },
                  { value: "CNAME", label: "CNAME - Domain" }
                ]}
              />
              <input
                className={errors.subdomain_target ? "invalid" : ""}
                value={form.subdomain_target}
                onChange={(e) => {
                  setForm({ ...form, subdomain_target: e.target.value.trim() });
                  setErrors({ ...errors, subdomain_target: "" });
                }}
                placeholder={subdomainTargetPlaceholder}
              />
            </div>
            {errors.subdomain_target ? <p className="error-text">{errors.subdomain_target}</p> : null}
            <label className="proxy-toggle">
              <input type="checkbox" checked={form.subdomain_proxied} onChange={(e) => setForm({ ...form, subdomain_proxied: e.target.checked })} />
              <span>Cloudflare proxy {form.subdomain_proxied ? "ON" : "OFF"}</span>
            </label>
          </div>
        ) : null}
        {!isPanelProduct && !isSubdomainProduct ? <div>
          <label><MapPin size={16} /> Lokasi Server</label>
          <GlassSelect invalid={Boolean(errors.server_location)} value={form.server_location} onChange={(value) => { setForm({ ...form, server_location: value }); setErrors({ ...errors, server_location: "" }); }} placeholder="Pilih lokasi server" options={locations.map((location) => ({ value: location, label: location }))} />
          {errors.server_location ? <p className="error-text">{errors.server_location}</p> : null}
        </div> : null}
        <div>
          <label><CalendarDays size={16} /> Durasi Langganan</label>
          <GlassSelect invalid={Boolean(errors.billing_duration)} value={form.billing_duration} onChange={(value) => { setForm({ ...form, billing_duration: value }); setErrors({ ...errors, billing_duration: "" }); }} placeholder="Pilih durasi" options={billingOptions.map((item) => ({ value: item, label: item }))} />
          {errors.billing_duration ? <p className="error-text">{errors.billing_duration}</p> : null}
          {isPanelProduct ? <p className="panel-billing-note">{panelBillingNote}</p> : null}
          {isSubdomainProduct ? <p className="panel-billing-note">Subdomain dipilih: {subdomainFqdn}. Record {form.subdomain_dns_type} diarahkan ke {form.subdomain_target || "target yang kamu isi"} dengan proxy {form.subdomain_proxied ? "ON" : "OFF"}.</p> : null}
        </div>
        <button className="primary-btn full" onClick={order} disabled={ordering || product.stock <= 0}>
          {ordering ? <Spinner label="Membuat pesanan" /> : <><ShoppingCart size={17} /> {isPanelProduct ? "Order Panel" : isSubdomainProduct ? "Order Subdomain" : "Order VPS"}</>}
        </button>
        <div className="order-total-preview">
          <span>Ringkasan harga</span>
          <strong>{rupiah(totalPrice)}</strong>
          <small>{isPanelProduct ? panelBillingNote : isSubdomainProduct ? `${subdomainFqdn} -> ${form.subdomain_target || "target DNS"} (${form.subdomain_dns_type}, proxy ${form.subdomain_proxied ? "ON" : "OFF"})` : `${rupiah(product.price)} x ${selectedMonths} bulan`}</small>
        </div>
      </section>
    </div>
  );
}
