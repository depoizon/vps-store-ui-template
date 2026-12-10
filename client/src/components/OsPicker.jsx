import { ChevronDown, Circle, CheckCircle2, MonitorCog, XCircle } from "lucide-react";

const icons = {
  Ubuntu: "U",
  Debian: "D",
  CentOS: "C",
  AlmaLinux: "A",
  "Rocky Linux": "R",
  "Windows Server": "W",
  Fedora: "F",
  "Arch Linux": "A"
};

export default function OsPicker({ systems, selected, onSelect, error }) {
  return (
    <section className={`os-editor ${selected ? "selected" : ""} ${error ? "error-box" : ""}`}>
      <div className="image-tabs">
        <button className="active">OS</button>
        <button type="button">Marketplace (264)</button>
        <button type="button">Custom Images</button>
      </div>
      <div className="image-list-head"><MonitorCog size={17} /> Choose an image</div>
      <div className="os-image-list">
        {systems.map((os) => {
          const isActive = selected === os.name;
          const disabled = !os.is_available;
          return (
            <button
              key={os.id}
              className={`os-image-row ${isActive ? "active" : ""}`}
              onClick={() => !disabled && onSelect(os.name)}
              disabled={disabled}
              title={disabled ? "Tidak tersedia" : `Pilih ${os.name}`}
            >
              <span className="os-radio">{isActive ? <CheckCircle2 size={20} /> : <Circle size={20} />}</span>
              <span className="os-icon">{icons[os.name] || os.name[0]}</span>
              <span className="os-name">
                <strong>{os.name}</strong>
                {os.name === "Fedora" ? <small>Requires an SSH Key</small> : null}
              </span>
              {os.status_text === "Recommended" ? <span className="recommended-badge">RECOMMENDED</span> : null}
              <span className="os-version">{os.version} <ChevronDown size={18} /></span>
              {disabled ? <XCircle className="os-unavailable" size={16} /> : null}
            </button>
          );
        })}
      </div>
      <button className="show-os-btn" type="button">Show all OS images</button>
      {selected ? <p className="success-text">Sistem operasi dipilih: {selected}</p> : null}
      {error ? <p className="error-text">{error}</p> : null}
    </section>
  );
}
