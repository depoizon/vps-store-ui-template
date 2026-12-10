import { Fragment, useEffect, useState } from "react";
import { Activity, Boxes, ClipboardList, Cpu, Eye, HardDrive, Layers3, ListChecks, MessageCircle, Save, Send, Trash2, UsersRound } from "lucide-react";
import Spinner from "../components/Spinner.jsx";
import Toast from "../components/Toast.jsx";
import PaymentProofButton from "../components/PaymentProofButton.jsx";
import GlassSelect from "../components/GlassSelect.jsx";
import { api, rupiah } from "../services/api.js";
import { useScrollReveal } from "../utils/useScrollReveal.js";


const emptyProduct = { name: "", processor_type: "Regular", description: "", cpu: "", ram: "", storage: "", bandwidth: "", location: "", billing_options: "1 bulan, 2 bulan, 3 bulan, 6 bulan, 12 bulan", price: "", stock: "", status: "active" };
const emptyOs = { name: "", version: "", recommended: "", status_text: "", is_available: true };
const emptyUser = { username: "", email: "", role: "user", status: "active", password: "" };
const statusOptions = [
  { value: "pending", label: "Pending", dot: "#f59e0b" },
  { value: "paid", label: "Melakukan Pembayaran", dot: "#3b82f6" },
  { value: "processing", label: "Proses", dot: "#6366f1" },
  { value: "active", label: "Aktif", dot: "#10b981" },
  { value: "success", label: "Sukses", dot: "#059669" },
  { value: "refund", label: "Refund Proses", dot: "#a855f7" },
  { value: "expired", label: "Berakhir", dot: "#94a3b8" },
  { value: "cancelled", label: "Cancelled", dot: "#ef4444" },
  { value: "failed", label: "Gagal", dot: "#b91c1c" },
];
const deletableOrderStatuses = ["success", "refund", "expired", "cancelled", "failed"];
const typeFilters = [
  { value: "all", label: "All" },
  { value: "vps", label: "VPS" },
  { value: "database", label: "Database" },
  { value: "panel", label: "Panel Pterodactyl" },
  { value: "subdomain", label: "Subdomain" }
];

function productTypeLabel(type) {
  if (type === "panel") return "Panel Pterodactyl";
  if (type === "subdomain") return "Subdomain";
  if (type === "database") return "Database";
  return "VPS";
}

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState("analytics");
  const [orderTypeFilter, setOrderTypeFilter] = useState("all");
  const [productTypeFilter, setProductTypeFilter] = useState("all");
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState({ processorBreakdown: [], tierBreakdown: [], topViewedProducts: [], ordersTrend: [] });
  const [products, setProducts] = useState([]);
  const [systems, setSystems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [productForm, setProductForm] = useState(emptyProduct);
  const [osForm, setOsForm] = useState(emptyOs);
  const [userForm, setUserForm] = useState(emptyUser);
  const [editingProduct, setEditingProduct] = useState(null);
  const [editingOs, setEditingOs] = useState(null);
  const [editingUser, setEditingUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState("");
  const [toast, setToast] = useState(null);
  const [activeChatOrder, setActiveChatOrder] = useState(null);
  const [messages, setMessages] = useState([]);
  const [chatText, setChatText] = useState("");

  async function loadAll() {
    setLoading(true);
    try {
      const [dashboard, p, os, o, u] = await Promise.all([
        api("/admin/dashboard"),
        api("/admin/products"),
        api("/admin/operating-systems"),
        api("/admin/orders"),
        api("/admin/users")
      ]);
      setStats(dashboard.stats);
      setAnalytics({
        processorBreakdown: dashboard.processorBreakdown || [],
        tierBreakdown: dashboard.tierBreakdown || [],
        topViewedProducts: dashboard.topViewedProducts || [],
        ordersTrend: dashboard.ordersTrend || []
      });
      setProducts(p.products);
      setSystems(os.operatingSystems);
      setOrders(o.orders);
      setUsers(u.users);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadAll(); }, []);

  useScrollReveal([activeTab, loading, stats, products, systems, orders, users]);

  async function saveProduct(e) {
    e.preventDefault();
    setSaving("product");
    try {
      const path = editingProduct ? `/admin/products/${editingProduct}` : "/admin/products";
      const method = editingProduct ? "PUT" : "POST";
      const res = await api(path, { method, body: productForm });
      setToast({ type: "success", message: res.message });
      setProductForm(emptyProduct);
      setEditingProduct(null);
      await loadAll();
    } catch (error) {
      setToast({ type: "error", message: error.message });
    } finally {
      setSaving("");
    }
  }

  async function removeProduct(id) {
    setSaving(`delete-product-${id}`);
    try {
      const res = await api(`/admin/products/${id}`, { method: "DELETE" });
      setToast({ type: "success", message: res.message });
      await loadAll();
    } catch (error) {
      setToast({ type: "error", message: error.message });
    } finally {
      setSaving("");
    }
  }

  async function saveOs(e) {
    e.preventDefault();
    setSaving("os");
    try {
      const path = editingOs ? `/admin/operating-systems/${editingOs}` : "/admin/operating-systems";
      const method = editingOs ? "PUT" : "POST";
      const res = await api(path, { method, body: osForm });
      setToast({ type: "success", message: res.message });
      setOsForm(emptyOs);
      setEditingOs(null);
      await loadAll();
    } catch (error) {
      setToast({ type: "error", message: error.message });
    } finally {
      setSaving("");
    }
  }

  async function removeOs(id) {
    setSaving(`delete-os-${id}`);
    try {
      const res = await api(`/admin/operating-systems/${id}`, { method: "DELETE" });
      setToast({ type: "success", message: res.message });
      await loadAll();
    } catch (error) {
      setToast({ type: "error", message: error.message });
    } finally {
      setSaving("");
    }
  }

  async function updateStatus(id, status) {
    setSaving(`order-${id}`);
    try {
      const res = await api(`/admin/orders/${id}/status`, { method: "PUT", body: { status } });
      setToast({ type: "success", message: res.message });
      await loadAll();
    } catch (error) {
      setToast({ type: "error", message: error.message });
    } finally {
      setSaving("");
    }
  }

  async function removeOrder(order) {
    if (!deletableOrderStatuses.includes(order.status)) {
      setToast({ type: "error", message: "Order hanya bisa dihapus jika statusnya Sukses, Refund, Cancelled, Berakhir, atau Gagal" });
      return;
    }
    if (!window.confirm(`Yakin ingin menghapus order ${order.invoice_code}? Data chat dan bukti pembayaran order ini juga akan dihapus.`)) return;
    setSaving(`delete-order-${order.id}`);
    try {
      const res = await api(`/admin/orders/${order.id}`, { method: "DELETE" });
      setToast({ type: "success", message: res.message });
      if (activeChatOrder?.id === order.id) {
        setActiveChatOrder(null);
        setMessages([]);
        setChatText("");
      }
      await loadAll();
    } catch (error) {
      setToast({ type: "error", message: error.message });
    } finally {
      setSaving("");
    }
  }

  function editProduct(product) {
    setEditingProduct(product.id);
    setProductForm({ ...product, price: String(product.price), stock: String(product.stock) });
    setActiveTab("products");
  }

  function editOs(os) {
    setEditingOs(os.id);
    setOsForm({ ...os, is_available: Boolean(os.is_available) });
    setActiveTab("os");
  }

  async function saveUser(e) {
    e.preventDefault();
    setSaving("user");
    try {
      const res = await api(`/admin/users/${editingUser}`, { method: "PUT", body: userForm });
      setToast({ type: "success", message: res.message });
      setUserForm(emptyUser);
      setEditingUser(null);
      await loadAll();
    } catch (error) {
      setToast({ type: "error", message: error.message });
    } finally {
      setSaving("");
    }
  }

  async function removeUser(id) {
    if (!window.confirm("Yakin ingin menghapus pengguna ini?")) return;
    setSaving(`delete-user-${id}`);
    try {
      const res = await api(`/admin/users/${id}`, { method: "DELETE" });
      setToast({ type: "success", message: res.message });
      await loadAll();
    } catch (error) {
      setToast({ type: "error", message: error.message });
    } finally {
      setSaving("");
    }
  }

  function editUser(user) {
    setEditingUser(user.id);
    setUserForm({ ...user, password: "" });
    setActiveTab("users");
  }

  async function openOrderChat(order) {
    try {
      setActiveChatOrder(order);
      const res = await api(`/admin/orders/${order.id}/messages`);
      setMessages(res.messages);
    } catch (error) {
      setToast({ type: "error", message: error.message });
      setMessages([]);
    }
  }

  async function sendAdminMessage(e) {
    e.preventDefault();
    if (!activeChatOrder || !chatText.trim()) return;
    setSaving("admin-chat");
    try {
      await api(`/admin/orders/${activeChatOrder.id}/messages`, { method: "POST", body: { message: chatText } });
      setChatText("");
      await openOrderChat(activeChatOrder);
    } catch (error) {
      setToast({ type: "error", message: error.message });
    } finally {
      setSaving("");
    }
  }

  async function deleteAdminMessage(messageId) {
    if (!activeChatOrder) return;
    if (!window.confirm("Yakin ingin menghapus pesan chat ini?")) return;
    setSaving(`delete-admin-message-${messageId}`);
    try {
      const res = await api(`/admin/orders/${activeChatOrder.id}/messages/${messageId}`, { method: "DELETE" });
      setToast({ type: "success", message: res.message });
      await openOrderChat(activeChatOrder);
    } catch (error) {
      setToast({ type: "error", message: error.message });
    } finally {
      setSaving("");
    }
  }

  if (loading) return <div className="page center"><Spinner label="Memuat dashboard admin" /></div>;
  const filteredOrders = orderTypeFilter === "all" ? orders : orders.filter((order) => (order.product_type || "vps") === orderTypeFilter);
  const filteredProducts = productTypeFilter === "all" ? products : products.filter((product) => (product.product_type || "vps") === productTypeFilter);

  return (
    <div className="page admin-page">
      <Toast toast={toast} onClose={() => setToast(null)} />
      <section className="section-head scroll-reveal">
        <p className="eyebrow"><Layers3 size={16} /> Admin Dashboard</p>
        <h1>Kelola KYYCAA STORE</h1>
      </section>

      <div className="stats-grid">
        <Stat icon={Boxes} label="Produk" value={stats.totalProducts} delay="100" />
        <Stat icon={ClipboardList} label="Order" value={stats.totalOrders} delay="200" />
        <Stat icon={HardDrive} label="Pending" value={stats.pendingOrders} delay="300" />
        <Stat icon={UsersRound} label="User" value={stats.totalUsers} delay="400" />
        <Stat icon={Eye} label="Dilihat" value={stats.totalViews} delay="500" />
      </div>

      <div className="tabs-line admin-tabs scroll-reveal delay-200">
        {["analytics", "orders", "products", "os", "users"].map((tab) => <button className={activeTab === tab ? "active" : ""} key={tab} onClick={() => setActiveTab(tab)}>{tab}</button>)}
      </div>

      {activeTab === "analytics" ? (
        <section className="analytics-layout">
          <article className="analysis-card chart-card scroll-reveal delay-100">
            <div className="analysis-head">
              <div>
                <p className="eyebrow"><Activity size={16} /> Kurva Analisis</p>
                <h2>Tren order 7 hari</h2>
              </div>
              <span className="badge ok">Live analytics</span>
            </div>
            <TrendChart data={analytics.ordersTrend} />
          </article>

          <article className="analysis-card scroll-reveal delay-200">
            <div className="analysis-head">
              <div>
                <p className="eyebrow"><Cpu size={16} /> CPU Options</p>
                <h2>Regular, Premium AMD, Premium Intel</h2>
              </div>
            </div>
            <BreakdownList items={analytics.processorBreakdown} tone="processor" />
          </article>

          <article className="analysis-card scroll-reveal delay-300">
            <div className="analysis-head">
              <div>
                <p className="eyebrow"><ListChecks size={16} /> Paket</p>
                <h2>Plan VPS aktif</h2>
              </div>
            </div>
            <BreakdownList items={analytics.tierBreakdown} tone="tier" />
          </article>

          <article className="analysis-card popular-card scroll-reveal delay-400">
            <div className="analysis-head">
              <div>
                <p className="eyebrow"><Eye size={16} /> Konten Populer</p>
                <h2>Produk sering dilihat</h2>
              </div>
            </div>
            <div className="transparent-list">
              {analytics.topViewedProducts.map((product, index) => (
                <div className="transparent-row" key={product.id}>
                  <strong>{index + 1}</strong>
                  <div>
                    <b>{product.name}</b>
                    <span>{product.processor_type} - {product.location} - stok {product.stock}</span>
                  </div>
                  <em>{product.view_count} views</em>
                </div>
              ))}
            </div>
          </article>
        </section>
      ) : null}

      {activeTab === "orders" ? (
        <section className="admin-section-panel scroll-reveal delay-100">
          <div className="admin-section-toolbar">
            <div>
              <p className="eyebrow"><ClipboardList size={16} /> Filter Order</p>
              <h2>Pisahkan order berdasarkan jenis layanan</h2>
            </div>
            <div className="admin-filter-pills">
              {typeFilters.map((item) => (
                <button type="button" key={item.value} className={orderTypeFilter === item.value ? "active" : ""} onClick={() => setOrderTypeFilter(item.value)}>
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div className="admin-filter-summary">
            <span>{filteredOrders.length} order ditampilkan</span>
            <small>{orderTypeFilter === "all" ? "Semua jenis layanan" : productTypeLabel(orderTypeFilter)}</small>
          </div>

          <div className="order-admin-list">
          {filteredOrders.map((order) => (
            <Fragment key={order.id}>
              <article className={`order-admin-card ${activeChatOrder?.id === order.id ? "chat-open" : ""}`}>
                <div className="order-admin-top">
                  <div className="order-admin-invoice">
                    <strong>{order.invoice_code}</strong>
                    <small>{order.email || "User tidak ditemukan"}</small>
                    <em>{productTypeLabel(order.product_type)}</em>
                  </div>
                  <div className="order-admin-price">
                    <strong>{rupiah(order.price)}</strong>
                  </div>
                </div>

                <div className="order-admin-divider" />

                <div className="order-admin-details">
                  <span><b>Produk</b>{order.product_name || "Produk tidak ditemukan"}</span>
                  <span><b>Jenis</b>{order.processor_type || "-"}</span>
                  <span><b>OS</b>{order.operating_system}</span>
                  <span><b>{order.product_type === "subdomain" ? "Subdomain" : "Lokasi"}</b>{order.product_type === "subdomain" ? (order.subdomain_fqdn || "-") : order.server_location}</span>
                  {order.product_type === "subdomain" ? <span><b>DNS</b>{order.subdomain_dns_type || "-"} ke {order.subdomain_target || "-"}</span> : null}
                  {order.product_type === "subdomain" ? <span><b>Proxy</b>{order.subdomain_proxied ? "Cloudflare ON" : "Cloudflare OFF"}</span> : null}
                </div>

                <div className="order-admin-divider" />

                <div className="order-admin-bottom">
                  <div className="order-admin-status-col">
                    <small>Status</small>
                    <GlassSelect inlineMenu small value={order.status} onChange={(val) => updateStatus(order.id, val)} disabled={saving === `order-${order.id}`} options={statusOptions} />
                  </div>
                  <div className="order-admin-actions-col">
                    <small>Pembayaran</small>
                    <div className="admin-order-actions">
                      {order.payment_proof_path ? <PaymentProofButton orderId={order.id} /> : <span className="muted">Belum ada</span>}
                      {order.chat_enabled ? <button className={`ghost-btn ${activeChatOrder?.id === order.id ? "active-chat-btn" : ""}`} onClick={() => openOrderChat(order)}><MessageCircle size={14} /> {activeChatOrder?.id === order.id ? "Chat terbuka" : "Chat"}</button> : null}
                      {deletableOrderStatuses.includes(order.status) ? (
                        <button className="danger-btn" onClick={() => removeOrder(order)} disabled={saving === `delete-order-${order.id}`}>
                          <Trash2 size={14} /> Hapus
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              </article>

              {activeChatOrder?.id === order.id ? (
                <section className="chat-panel admin-chat-panel inline-order-chat scroll-reveal in-view">
                  <div className="chat-head">
                    <div>
                      <p className="eyebrow"><MessageCircle size={16} /> Chat Pembeli</p>
                      <h2>{order.invoice_code}</h2>
                    </div>
                    <button onClick={() => setActiveChatOrder(null)}>Tutup</button>
                  </div>
                  <div className="chat-messages">
                    {messages.length ? messages.map((item) => (
                      <div className={`chat-bubble ${item.sender_role}`} key={item.id}>
                        <div className="chat-bubble-head">
                          <span>{item.sender_role === "admin" ? "Admin" : "User"}</span>
                          <button type="button" className="icon-danger-btn" onClick={() => deleteAdminMessage(item.id)} disabled={saving === `delete-admin-message-${item.id}`} title="Hapus pesan">
                            <Trash2 size={14} />
                          </button>
                        </div>
                        <p>{item.message}</p>
                        <small>{new Date(item.created_at).toLocaleString("id-ID")}</small>
                      </div>
                    )) : <p className="muted">Belum ada pesan. Kirim pesan pertama ke pembeli.</p>}
                  </div>
                  <form className="chat-form" onSubmit={sendAdminMessage}>
                    <input value={chatText} onChange={(e) => setChatText(e.target.value)} placeholder="Balas pelanggan" />
                    <button className="primary-btn" disabled={saving === "admin-chat"}>{saving === "admin-chat" ? <Spinner label="Kirim" /> : <><Send size={16} /> Kirim</>}</button>
                  </form>
                </section>
              ) : null}
            </Fragment>
          ))}
          {!filteredOrders.length ? (
            <article className="order-empty-state">
              <strong>{orders.length ? "Tidak ada order pada filter ini" : "Belum ada order"}</strong>
              <p>{orders.length ? "Pilih filter lain untuk melihat order dari jenis layanan berbeda." : "Order baru akan tampil di sini setelah pembeli membuat pesanan. Jika pembeli sudah order, tekan refresh browser atau login admin ulang."}</p>
              <button className="ghost-btn" onClick={loadAll}>Muat ulang order</button>
            </article>
          ) : null}
          </div>
        </section>
      ) : null}

      {activeTab === "products" ? (
        <section className="admin-grid">
          <form className="glass-form scroll-reveal delay-100" onSubmit={saveProduct}>
            <h2>{editingProduct ? "Edit Produk" : "Tambah Produk"}</h2>
            {Object.keys(emptyProduct).map((key) => key === "processor_type" ? (
              <GlassSelect key={key} value={productForm.processor_type} onChange={(val) => setProductForm({ ...productForm, processor_type: val })} options={["Regular", "Premium AMD", "Premium Intel", "Database Regular", "Database Premium AMD", "Database Premium Intel", "Database Engine", "Pterodactyl Panel", "Subdomain Cloudflare"].map(s => ({ label: s, value: s }))} />
            ) : key === "status" ? (
              <GlassSelect key={key} value={productForm.status} onChange={(val) => setProductForm({ ...productForm, status: val })} options={[{ label: "active", value: "active" }, { label: "inactive", value: "inactive" }]} />
            ) : (
              <input key={key} required placeholder={key} value={productForm[key]} onChange={(e) => setProductForm({ ...productForm, [key]: e.target.value })} />
            ))}
            <button className="primary-btn full" disabled={saving === "product"}>{saving === "product" ? <Spinner label="Menyimpan" /> : <><Save size={17} /> Simpan Produk</>}</button>
          </form>
          <div className="admin-products-area scroll-reveal delay-200">
            <div className="admin-section-toolbar compact">
              <div>
                <p className="eyebrow"><Boxes size={16} /> Filter Produk</p>
                <h2>Katalog berdasarkan jenis</h2>
              </div>
              <div className="admin-filter-pills">
                {typeFilters.map((item) => (
                  <button type="button" key={item.value} className={productTypeFilter === item.value ? "active" : ""} onClick={() => setProductTypeFilter(item.value)}>
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="admin-filter-summary">
              <span>{filteredProducts.length} produk ditampilkan</span>
              <small>{productTypeFilter === "all" ? "Semua produk" : productTypeLabel(productTypeFilter)}</small>
            </div>
          <div className="table-wrap admin-table">
            <table>
              <thead><tr><th>Nama</th><th>Jenis</th><th>Processor</th><th>Harga</th><th>Stok</th><th>Status</th><th>Aksi</th></tr></thead>
              <tbody>{filteredProducts.map((product) => <tr key={product.id}><td>{product.name}</td><td><span className="type-chip">{productTypeLabel(product.product_type)}</span></td><td>{product.processor_type}</td><td>{rupiah(product.price)}</td><td>{product.stock}</td><td><span className={`badge ${product.status === "active" ? "ok" : "danger"}`}>{product.status}</span></td><td><div className="table-actions"><button onClick={() => editProduct(product)}>Edit</button><button className="danger-btn" onClick={() => removeProduct(product.id)}>Hapus</button></div></td></tr>)}</tbody>
            </table>
          </div>
          </div>
        </section>
      ) : null}

      {activeTab === "os" ? (
        <section className="admin-grid">
          <form className="glass-form scroll-reveal delay-100" onSubmit={saveOs}>
            <h2>{editingOs ? "Edit OS" : "Tambah OS"}</h2>
            <input required placeholder="name" value={osForm.name} onChange={(e) => setOsForm({ ...osForm, name: e.target.value })} />
            <input required placeholder="version" value={osForm.version} onChange={(e) => setOsForm({ ...osForm, version: e.target.value })} />
            <input required placeholder="recommended" value={osForm.recommended} onChange={(e) => setOsForm({ ...osForm, recommended: e.target.value })} />
            <input required placeholder="status_text" value={osForm.status_text} onChange={(e) => setOsForm({ ...osForm, status_text: e.target.value })} />
            <label className="check-row"><input type="checkbox" checked={osForm.is_available} onChange={(e) => setOsForm({ ...osForm, is_available: e.target.checked })} /> Tersedia</label>
            <button className="primary-btn full" disabled={saving === "os"}>{saving === "os" ? <Spinner label="Menyimpan" /> : "Simpan OS"}</button>
          </form>
          <div className="table-wrap admin-table scroll-reveal delay-200">
            <table>
              <thead><tr><th>OS</th><th>Versi</th><th>Status</th><th>Aksi</th></tr></thead>
              <tbody>{systems.map((os) => <tr key={os.id}><td>{os.name}</td><td>{os.version}</td><td><span className={`badge ${os.is_available ? "ok" : "danger"}`}>{os.is_available ? "Tersedia" : "Tidak tersedia"}</span></td><td><div className="table-actions"><button onClick={() => editOs(os)}>Edit</button><button className="danger-btn" onClick={() => removeOs(os.id)}>Hapus</button></div></td></tr>)}</tbody>
            </table>
          </div>
        </section>
      ) : null}

      {activeTab === "users" ? (
        <section className="admin-grid">
          {editingUser ? (
            <form className="glass-form scroll-reveal delay-100" onSubmit={saveUser}>
              <h2>Edit User</h2>
              <input required placeholder="Username" value={userForm.username} onChange={(e) => setUserForm({ ...userForm, username: e.target.value })} />
              <input required type="email" placeholder="Email" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} />
              <GlassSelect value={userForm.role} onChange={(val) => setUserForm({ ...userForm, role: val })} options={[{ label: "User", value: "user" }, { label: "Admin", value: "admin" }]} />
              <GlassSelect value={userForm.status} onChange={(val) => setUserForm({ ...userForm, status: val })} options={[{ label: "Active", value: "active" }, { label: "Frozen / Dibekukan", value: "frozen" }]} />
              <input type="password" placeholder="Password baru (kosongkan bila tetap)" value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} />
              <button className="primary-btn full" disabled={saving === "user"}>{saving === "user" ? <Spinner label="Menyimpan" /> : "Simpan Perubahan"}</button>
              <button className="ghost-btn full" type="button" onClick={() => { setEditingUser(null); setUserForm(emptyUser); }}>Batal</button>
            </form>
          ) : null}

          <div className="table-wrap admin-table scroll-reveal delay-200" style={editingUser ? {} : { gridColumn: "1 / -1" }}>
            <table>
              <thead><tr><th>Telegram</th><th>Email</th><th>Role</th><th>Status</th><th>Dibuat</th><th>Aksi</th></tr></thead>
              <tbody>{users.map((user) => (
                <tr key={user.id}>
                  <td>
                    <div className="telegram-user-cell">
                      {user.telegram_photo_url ? <img src={user.telegram_photo_url} alt={user.username || "Telegram"} /> : <span className="telegram-avatar-fallback">{(user.username || user.email || "?").slice(0, 1).toUpperCase()}</span>}
                      <div>
                        <strong>{user.username || "-"}</strong>
                        <small>{user.telegram_id ? `ID ${user.telegram_id}` : "Belum terhubung"}</small>
                      </div>
                    </div>
                  </td>
                  <td>{user.email}</td>
                  <td>{user.role}</td>
                  <td><span className={`badge ${user.status === 'active' ? 'ok' : 'danger'}`}>{user.status}</span></td>
                  <td>{new Date(user.created_at).toLocaleString("id-ID")}</td>
                  <td>
                    <div className="table-actions">
                    <button onClick={() => editUser(user)}>Edit</button>
                    <button className="danger-btn" onClick={() => removeUser(user.id)} disabled={saving === `delete-user-${user.id}`}>Hapus</button>
                    </div>
                  </td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  );
}

function Stat({ icon: Icon, label, value, delay = "0" }) {
  return <article className={`stat-card scroll-reveal delay-${delay}`}><Icon size={24} /><span>{label}</span><strong>{value}</strong></article>;
}

function TrendChart({ data }) {
  const values = data.map((item) => Number(item.total || 0));
  const max = Math.max(1, ...values);
  const points = data.map((item, index) => {
    const x = data.length <= 1 ? 50 : (index / (data.length - 1)) * 100;
    const y = 86 - (Number(item.total || 0) / max) * 62;
    return `${x},${y}`;
  }).join(" ");

  return (
    <div className="trend-chart">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(35, 136, 255, 0.35)" />
            <stop offset="100%" stopColor="rgba(35, 136, 255, 0)" />
          </linearGradient>
        </defs>
        <polyline className="trend-area" points={`0,90 ${points} 100,90`} />
        <polyline className="trend-line" points={points} />
      </svg>
      <div className="chart-labels">
        {data.map((item) => <span key={item.label}><b>{item.total}</b>{new Date(item.label).toLocaleDateString("id-ID", { day: "2-digit", month: "short" })}</span>)}
      </div>
    </div>
  );
}

function BreakdownList({ items, tone }) {
  const max = Math.max(1, ...items.map((item) => Number(item.total || 0)));
  return (
    <div className="breakdown-list">
      {items.map((item) => (
        <div className="breakdown-item" key={item.label}>
          <div>
            <strong>{item.label}</strong>
            <span>{item.total} produk - {item.stock} stok</span>
          </div>
          <div className="bar-track">
            <span className={tone} style={{ width: `${Math.max(10, (item.total / max) * 100)}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}
