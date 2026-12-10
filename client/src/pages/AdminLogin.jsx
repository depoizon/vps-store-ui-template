import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Spinner from "../components/Spinner.jsx";
import Toast from "../components/Toast.jsx";
import { api, setSession } from "../services/api.js";
import { useScrollReveal } from "../utils/useScrollReveal.js";

export default function AdminLogin() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ identity: "admin", password: "" });
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api("/auth/admin-login", { method: "POST", body: form });
      setSession(res);
      navigate("/admin");
    } catch (error) {
      setToast({ type: "error", message: error.message });
    } finally {
      setLoading(false);
    }
  }

  useScrollReveal();

  return (
    <div className="auth-page">
      <Toast toast={toast} onClose={() => setToast(null)} />
      <form className="auth-card compact scroll-reveal" onSubmit={submit}>
        <ShieldCheck size={42} />
        <h1>Admin Login</h1>
        <label>Username / Email Admin</label>
        <input value={form.identity} onChange={(e) => setForm({ ...form, identity: e.target.value })} />
        <label>Password</label>
        <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="password admin dari .env" />
        <button className="primary-btn full" disabled={loading}>{loading ? <Spinner label="Masuk" /> : "Masuk Dashboard"}</button>
      </form>
    </div>
  );
}
