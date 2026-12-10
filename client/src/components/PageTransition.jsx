import { useLocation } from "react-router-dom";

export default function PageTransition({ children }) {
  const location = useLocation();
  return (
    <div className="route-shell" key={location.pathname}>
      <div className="route-glass-sweep" aria-hidden="true" />
      <div className="page-transition">
        {children}
      </div>
    </div>
  );
}
