import { useEffect, useState } from "react";
import { MessageCircle, QrCode, Send, ServerCog, Trash2, Upload, UserRound } from "lucide-react";
import Spinner from "../components/Spinner.jsx";
import Toast from "../components/Toast.jsx";
import PaymentProofButton from "../components/PaymentProofButton.jsx";
import { api, getUser, rupiah, uploadApi } from "../services/api.js";
import { useScrollReveal } from "../utils/useScrollReveal.js";


export default function Dashboard() {
  const user = getUser();
  const [orders, setOrders] = useState([]);
  const [activeOrder, setActiveOrder] = useState(null);
  const [messages, setMessages] = useState([]);
  const [chatText, setChatText] = useState("");
  const [proofFile, setProofFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState("");
  const [toast, setToast] = useState(null);

  async function loadOrders() {
    const res = await api("/orders/my");
    setOrders(res.orders);
    if (activeOrder) {
      const fresh = res.orders.find((order) => order.id === activeOrder.id);
      if (fresh) setActiveOrder(fresh);
    }
  }

  useEffect(() => {
    loadOrders().finally(() => setLoading(false));
  }, []);

  useScrollReveal([orders, loading, activeOrder]);

  async function uploadProof(order) {
    if (!proofFile) {
      setToast({ type: "error", message: "Pilih foto bukti transfer terlebih dahulu" });
      return;
    }
    const data = new FormData();
    data.append("proof", proofFile);
    setSaving(`proof-${order.id}`);
    try {
      const res = await uploadApi(`/orders/${order.id}/payment-proof`, data);
      setToast({ type: "success", message: res.message });
      setProofFile(null);
      await loadOrders();
      await openChat({ ...order, chat_enabled: 1 });
    } catch (error) {
      setToast({ type: "error", message: error.message });
    } finally {
      setSaving("");
    }
  }

  async function openChat(order) {
    try {
      setActiveOrder(order);
      if (!order.chat_enabled) return;
      const res = await api(`/orders/${order.id}/messages`);
      setMessages(res.messages);
    } catch (error) {
      setToast({ type: "error", message: error.message });
      setMessages([]);
    }
  }

  async function sendMessage(e) {
    e.preventDefault();
    if (!activeOrder || !chatText.trim()) return;
    setSaving("chat");
    try {
      await api(`/orders/${activeOrder.id}/messages`, { method: "POST", body: { message: chatText } });
      setChatText("");
      await openChat(activeOrder);
    } catch (error) {
      setToast({ type: "error", message: error.message });
    } finally {
      setSaving("");
    }
  }

  async function deleteMessage(messageId) {
    if (!activeOrder) return;
    if (!window.confirm("Yakin ingin menghapus pesan ini?")) return;
    setSaving(`delete-message-${messageId}`);
    try {
      const res = await api(`/orders/${activeOrder.id}/messages/${messageId}`, { method: "DELETE" });
      setToast({ type: "success", message: res.message });
      await openChat(activeOrder);
    } catch (error) {
      setToast({ type: "error", message: error.message });
    } finally {
      setSaving("");
    }
  }

  return (
    <div className="page">
      <Toast toast={toast} onClose={() => setToast(null)} />
      <section className="dashboard-head scroll-reveal">
        {user?.telegram_photo_url ? <img className="profile-photo" src={user.telegram_photo_url} alt={user?.username || "Profil Telegram"} /> : null}
        <div>
          <p className="eyebrow"><UserRound size={16} /> Dashboard User</p>
          <h1>Halo, {user?.username || user?.email}</h1>
          <p>{user?.telegram_id ? `Terhubung Telegram ID ${user.telegram_id}` : "Login aktif menggunakan email dan password"}</p>
        </div>
      </section>

      <h2>Riwayat Pesanan</h2>
      {loading ? <Spinner label="Memuat pesanan" /> : (
        <div className="order-list">
          {orders.map((order, index) => (
            <article className={`order-card scroll-reveal delay-${Math.min(4, index) * 100}`} key={order.id}>
              <div className="order-card-head">
                <div>
                  <p className="eyebrow"><ServerCog size={15} /> {order.invoice_code}</p>
                  <h3>{order.product_name}</h3>
                  <p>{order.processor_type} - {order.operating_system} - {order.server_location} - {order.billing_duration}</p>
                </div>
                <div className="order-price">
                  <span className={`status ${order.status}`}>{order.status}</span>
                  <strong>{rupiah(order.price)}</strong>
                </div>
              </div>

              {order.status === "pending" ? (
                <div className="payment-box">
                  <div className="qris-panel">
                    {import.meta.env.VITE_QRIS_IMAGE && <img src={import.meta.env.VITE_QRIS_IMAGE} alt="QRIS pembayaran" />}
                    <div>
                      <p className="eyebrow"><QrCode size={15} /> Pembayaran QRIS</p>
                      <h4>{import.meta.env.VITE_QRIS_IMAGE ? "Pindai QRIS dan bayar sesuai total invoice." : "QRIS belum dikonfigurasi."}</h4>
                      <p>Setelah transfer berhasil, upload foto bukti transaksi. Status pesanan otomatis menjadi proses dan chat admin akan terbuka.</p>
                    </div>
                  </div>
                  <div className="proof-upload">
                    <label><Upload size={16} /> Upload bukti transfer</label>
                    <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setProofFile(e.target.files?.[0] || null)} />
                    <button className="success-btn full" onClick={() => uploadProof(order)} disabled={saving === `proof-${order.id}`}>
                      {saving === `proof-${order.id}` ? <Spinner label="Upload" /> : "Kirim Bukti Pembayaran"}
                    </button>
                  </div>
                </div>
              ) : null}

              {order.payment_proof_path ? (
                <div className="proof-preview">
                  <span>Bukti pembayaran terkirim</span>
                  <PaymentProofButton orderId={order.id} />
                </div>
              ) : null}

              {order.subdomain_fqdn || order.vps_ip || order.vps_username || order.vps_password ? (
                <div className="service-credentials">
                  <strong>Detail layanan</strong>
                  {order.subdomain_fqdn ? <span>Subdomain: <a href={`https://${order.subdomain_fqdn}`} target="_blank" rel="noreferrer">{order.subdomain_fqdn}</a></span> : null}
                  {order.subdomain_dns_type ? <span>DNS: <b>{order.subdomain_dns_type}</b> ke <b>{order.subdomain_target}</b></span> : null}
                  {order.subdomain_dns_type ? <span>Cloudflare Proxy: <b>{order.subdomain_proxied ? "ON" : "OFF"}</b></span> : null}
                  {order.vps_ip ? <span>Panel/IP: <a href={order.vps_ip.startsWith("http") ? order.vps_ip : `http://${order.vps_ip}`} target="_blank" rel="noreferrer">{order.vps_ip}</a></span> : null}
                  {order.vps_username ? <span>Username: <b>{order.vps_username}</b></span> : null}
                  {order.vps_password ? <span>Password: <b>{order.vps_password}</b></span> : null}
                </div>
              ) : null}

              {order.chat_enabled ? (
                <button className="ghost-btn" onClick={() => openChat(order)}><MessageCircle size={16} /> Buka Chat Admin</button>
              ) : null}
            </article>
          ))}
          {!orders.length ? <div className="table-wrap"><table><tbody><tr><td>Belum ada pesanan.</td></tr></tbody></table></div> : null}
        </div>
      )}

      {activeOrder?.chat_enabled ? (
        <section className="chat-panel scroll-reveal delay-200">
          <div className="chat-head">
            <div>
              <p className="eyebrow"><MessageCircle size={16} /> Chat Admin</p>
              <h2>{activeOrder.invoice_code}</h2>
            </div>
            <button onClick={() => setActiveOrder(null)}>Tutup</button>
          </div>
          <div className="chat-messages">
            {messages.map((item) => (
              <div className={`chat-bubble ${item.sender_role}`} key={item.id}>
                <div className="chat-bubble-head">
                  <span>{item.sender_role === "admin" ? "Admin" : "Saya"}</span>
                  {item.sender_role === "user" ? (
                    <button type="button" className="icon-danger-btn" onClick={() => deleteMessage(item.id)} disabled={saving === `delete-message-${item.id}`} title="Hapus pesan">
                      <Trash2 size={14} />
                    </button>
                  ) : null}
                </div>
                <p>{item.message}</p>
                <small>{new Date(item.created_at).toLocaleString("id-ID")}</small>
              </div>
            ))}
          </div>
          <form className="chat-form" onSubmit={sendMessage}>
            <input value={chatText} onChange={(e) => setChatText(e.target.value)} placeholder="Tulis pesan ke admin" />
            <button className="primary-btn" disabled={saving === "chat"}>{saving === "chat" ? <Spinner label="Kirim" /> : <><Send size={16} /> Kirim</>}</button>
          </form>
        </section>
      ) : null}
    </div>
  );
}
