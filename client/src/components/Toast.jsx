export default function Toast({ toast, onClose }) {
  if (!toast) return null;
  return (
    <div className={`toast ${toast.type === "error" ? "toast-error" : "toast-success"}`} role="status">
      <span>{toast.message}</span>
      <button onClick={onClose} aria-label="Tutup notifikasi">x</button>
    </div>
  );
}
