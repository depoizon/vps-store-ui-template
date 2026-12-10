import { useState } from "react";
import { getToken } from "../services/api.js";

export default function PaymentProofButton({ orderId }) {
  const [state, setState] = useState("idle");

  async function download() {
    setState("loading");
    try {
      const api = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
      const response = await fetch(api + "/orders/" + encodeURIComponent(orderId) + "/payment-proof", {
        headers: { Authorization: "Bearer " + getToken() }
      });
      if (!response.ok) throw new Error("Unduhan gagal");
      const blob = await response.blob();
      const extension = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" }[blob.type] || "bin";
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "bukti-pembayaran." + extension;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setState("idle");
    } catch {
      setState("error");
    }
  }

  return <button type="button" className="ghost-btn" disabled={state === "loading"} onClick={download}>
    {state === "loading" ? "Mengunduh…" : state === "error" ? "Coba unduh lagi" : "Unduh bukti"}
  </button>;
}
