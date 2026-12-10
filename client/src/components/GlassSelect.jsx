import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export default function GlassSelect({ value, onChange, options, placeholder = "Pilih", invalid = false, disabled = false, small = false, inlineMenu = false }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const selected = options.find((item) => item.value === value);

  useEffect(() => {
    function close(event) {
      if (!wrapRef.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  function pick(nextValue) {
    onChange(nextValue);
    setOpen(false);
  }

  function renderLabel(item) {
    if (!item.dot) return item.label;
    return <><span className="select-dot" style={{ background: item.dot }} />{item.label}</>;
  }

  return (
    <div className={`glass-select ${open ? "open" : ""} ${invalid ? "invalid" : ""} ${disabled ? "disabled" : ""} ${small ? "small" : ""} ${inlineMenu ? "inline-menu" : ""}`} ref={wrapRef}>
      <button type="button" className="glass-select-button" onClick={() => !disabled && setOpen((next) => !next)} aria-expanded={open} disabled={disabled}>
        <span className={selected ? "" : "placeholder"}>{selected ? renderLabel(selected) : placeholder}</span>
        <ChevronDown size={small ? 14 : 18} />
      </button>
      {open ? (
        <div className="glass-select-menu">
          {options.map((item) => (
            <button type="button" className={value === item.value ? "active" : ""} key={item.value} onClick={() => pick(item.value)}>
              {renderLabel(item)}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
