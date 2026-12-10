import { Cpu, Database, HardDrive, MapPin, Microchip, Zap } from "lucide-react";
import { Link } from "react-router-dom";
import { rupiah } from "../services/api.js";

export default function ProductCard({ product }) {
  const available = product.stock > 0;
  return (
    <article className="product-card scroll-reveal">
      <div className="card-top">
        <div>
          <p className="eyebrow"><Microchip size={15} /> {product.processor_type}</p>
          <h3>{product.name}</h3>
        </div>
        <span className={`badge ${available ? "ok" : "danger"}`}>{available ? `${product.stock} stok` : "Habis"}</span>
      </div>
      <p className="muted">{product.description}</p>
      <div className="spec-grid">
        <span><Cpu size={16} /> {product.cpu}</span>
        <span><Microchip size={16} /> {product.processor_type}</span>
        <span><Zap size={16} /> {product.ram}</span>
        <span><HardDrive size={16} /> {product.storage}</span>
        <span><Database size={16} /> {product.bandwidth}</span>
        <span><MapPin size={16} /> {product.location}</span>
      </div>
      <div className="price-row">
        <strong>{rupiah(product.price)}<small>/bulan</small></strong>
        <Link className={`primary-btn ${!available ? "disabled" : ""}`} to={`/products/${product.id}`}>Pesan Sekarang</Link>
      </div>
    </article>
  );
}
