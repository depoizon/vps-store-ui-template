import { useState } from "react";
import { KeyRound, LockKeyhole, Mail, MessageCircle, Send, ShieldCheck, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Spinner from "../components/Spinner.jsx";
import Toast from "../components/Toast.jsx";
import { api, setSession } from "../services/api.js";
import { useScrollReveal } from "../utils/useScrollReveal.js";


export default function Login() {
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ email: "", password: "", otp_code: "" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState("");
  const [toast, setToast] = useState(null);
  const [success, setSuccess] = useState("");
  const [registerStep, setRegisterStep] = useState("account");
  const [botLink, setBotLink] = useState("");

  function update(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: "" }));
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setErrors({});
    setSuccess("");
    setLoading("");
    setRegisterStep("account");
  }

  function validateBase() {
    const nextErrors = {};
    if (!form.email.trim()) nextErrors.email = "Email wajib diisi";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) nextErrors.email = "Format email tidak valid";
    if (!form.password.trim()) nextErrors.password = "Password wajib diisi";
    else if (form.password.length < 6) nextErrors.password = "Password minimal 6 karakter";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function login(e) {
    e.preventDefault();
    if (!validateBase()) return;
    setLoading("login");
    try {
      const res = await api("/auth/login", { method: "POST", body: { email: form.email, password: form.password } });
      setSession(res);
      setToast({ type: "success", message: "Login berhasil" });
      setTimeout(() => navigate("/dashboard"), 500);
    } catch (error) {
      setToast({ type: "error", message: error.message });
    } finally {
      setLoading("");
    }
  }

  async function requestRegisterOtp(e) {
    e.preventDefault();
    if (!validateBase()) return;
    setLoading("register-otp");
    try {
      const res = await api("/auth/register-request", {
        method: "POST",
        body: { email: form.email, password: form.password }
      });
      setToast({ type: "success", message: res.message });
      setBotLink(res.bot_link);
      setRegisterStep("telegram");
      setSuccess("Tekan tombol ambil OTP, lalu tekan Start di bot Telegram.");
    } catch (error) {
      setToast({ type: "error", message: error.message });
    } finally {
      setLoading("");
    }
  }

  async function verifyRegister(e) {
    e.preventDefault();
    if (!form.otp_code.trim()) {
      setErrors({ otp_code: "Kode OTP wajib diisi" });
      return;
    }
    setLoading("verify");
    try {
      const res = await api("/auth/register-verify", { method: "POST", body: { email: form.email, otp_code: form.otp_code } });
      setSession(res);
      setToast({ type: "success", message: "Register berhasil" });
      setSuccess("Register berhasil");
      setTimeout(() => navigate("/dashboard"), 650);
    } catch {
      setErrors({ otp_code: "OTP salah atau sudah kedaluwarsa" });
      setToast({ type: "error", message: "OTP salah atau sudah kedaluwarsa" });
    } finally {
      setLoading("");
    }
  }

  useScrollReveal([mode, registerStep]);

  return (
    <div className="auth-page">
      <Toast toast={toast} onClose={() => setToast(null)} />
      <section className={`auth-card auth-${mode} scroll-reveal`}>
        <div className="auth-illustration">
          <div className="auth-glow-orbit">
            <span />
            <span />
            <Mail size={52} />
          </div>
          <p className="eyebrow"><Sparkles size={15} /> Depoizon Secure Access</p>
          <h1>{mode === "login" ? "LOGIN" : "REGISTER"}</h1>
          <p>{mode === "login" ? "Masuk menggunakan email dan password akun Anda." : "Buat akun, ambil OTP lewat bot Telegram, lalu verifikasi di website."}</p>
          <div className="auth-security-list">
            <span><LockKeyhole size={16} /> Password terenkripsi</span>
            <span><ShieldCheck size={16} /> JWT session aman</span>
            <span><MessageCircle size={16} /> OTP register via Telegram</span>
          </div>
          <div className="auth-switch">
            <button className={mode === "login" ? "active" : ""} onClick={() => switchMode("login")} type="button" aria-pressed={mode === "login"}>Login</button>
            <button className={mode === "register" ? "active" : ""} onClick={() => switchMode("register")} type="button" aria-pressed={mode === "register"}>Register</button>
          </div>
        </div>

        {mode === "login" ? (
          <form key="login-form" className="form auth-main-form auth-panel-motion" onSubmit={login}>
            <div className="auth-form-head">
              <h2>Masuk akun</h2>
              <p>Gunakan email dan password yang sudah terdaftar.</p>
            </div>
            <label>Email</label>
            <input className={errors.email ? "invalid" : ""} value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="contoh: andi@email.com" />
            {errors.email ? <p className="error-text">{errors.email}</p> : null}

            <label>Password</label>
            <input className={errors.password ? "invalid" : ""} type="password" value={form.password} onChange={(e) => update("password", e.target.value)} placeholder="Minimal 6 karakter" />
            {errors.password ? <p className="error-text">{errors.password}</p> : null}

            <button className="primary-btn full" disabled={loading === "login"}>
              {loading === "login" ? <Spinner label="Login" /> : <><KeyRound size={17} /> Login</>}
            </button>
          </form>
        ) : (
          <div key="register-form" className="register-stack auth-panel-motion">
            <div className="auth-form-head">
              <h2>Buat akun baru</h2>
              <p>{registerStep === "account" ? "Isi email dan sandi terlebih dahulu." : "Buka bot, tekan Start, lalu masukkan OTP dari Telegram."}</p>
            </div>
            {registerStep === "account" ? (
              <form className="form" onSubmit={requestRegisterOtp}>
                <label>Email</label>
                <input className={errors.email ? "invalid" : ""} value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="contoh: andi@email.com" />
                {errors.email ? <p className="error-text">{errors.email}</p> : null}

                <label>Password</label>
                <input className={errors.password ? "invalid" : ""} type="password" value={form.password} onChange={(e) => update("password", e.target.value)} placeholder="Minimal 6 karakter" />
                {errors.password ? <p className="error-text">{errors.password}</p> : null}

                <button className="primary-btn full" disabled={loading === "register-otp"}>
                  {loading === "register-otp" ? <Spinner label="Menyiapkan OTP" /> : <><Send size={17} /> Lanjut ambil OTP</>}
                </button>
              </form>
            ) : (
              <form className="form telegram-step" onSubmit={verifyRegister}>
                <a className="telegram-otp-card" href={botLink} target="_blank" rel="noreferrer">
                  <MessageCircle size={24} />
                  <span>
                    <b>Ambil OTP Telegram</b>
                    <small>Tekan tombol ini, lalu tekan Start di bot.</small>
                  </span>
                </a>
                <label>Kode OTP Telegram</label>
                <input className={errors.otp_code ? "invalid" : success === "Register berhasil" ? "valid" : ""} value={form.otp_code} maxLength={6} onChange={(e) => update("otp_code", e.target.value.replace(/\D/g, ""))} placeholder="6 digit OTP" />
                {errors.otp_code ? <p className="error-text">{errors.otp_code}</p> : null}
                {success ? <p className="success-text">{success}</p> : null}
                <button className="success-btn full" disabled={loading === "verify"}>
                  {loading === "verify" ? <Spinner label="Verifikasi" /> : <><ShieldCheck size={17} /> Verifikasi & Register</>}
                </button>
                <button className="ghost-btn full" type="button" onClick={() => setRegisterStep("account")}>Ubah email atau sandi</button>
              </form>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
