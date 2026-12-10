import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="page center not-found">
      <h1>404</h1>
      <p>Halaman tidak ditemukan.</p>
      <Link className="primary-btn" to="/">Kembali ke Beranda</Link>
    </div>
  );
}
