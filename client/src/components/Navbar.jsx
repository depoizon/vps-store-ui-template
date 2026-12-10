import { Link, NavLink, useNavigate } from "react-router-dom";
import { FileText, Home, LayoutDashboard, LogOut, Server, UserRound } from "lucide-react";
import { clearSession, getUser } from "../services/api.js";

export default function Navbar() {
  const navigate = useNavigate();
  const user = getUser();
  const isAdmin = user?.role === "admin";

  function logout() {
    clearSession();
    navigate("/");
  }

  return (
    <header className="navbar">
      <Link to="/" className="brand"><Server size={22} /> KYYCAA STORE</Link>
      <nav>
        {user ? <NavLink to="/"><Home size={17} /> Home</NavLink> : null}
        <NavLink to="/products">Produk</NavLink>
        <NavLink to="/design"><FileText size={17} /> Penjelasan</NavLink>
        {isAdmin ? <NavLink to="/admin"><LayoutDashboard size={17} /> Dashboard Admin</NavLink> : null}
        {!user ? <NavLink to="/login"><UserRound size={17} /> Login</NavLink> : null}
        {user ? <button className="nav-button" onClick={logout}><LogOut size={17} /> Logout</button> : null}
      </nav>
    </header>
  );
}
