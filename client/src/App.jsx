import { Navigate, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import PageTransition from "./components/PageTransition.jsx";
import Landing from "./pages/Landing.jsx";
import Login from "./pages/Login.jsx";
import Products from "./pages/Products.jsx";
import ProductDetail from "./pages/ProductDetail.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import AdminLogin from "./pages/AdminLogin.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import NotFound from "./pages/NotFound.jsx";
import DesignExplanation from "./pages/DesignExplanation.jsx";
import { getUser } from "./services/api.js";

function Protected({ children, admin = false }) {
  const user = getUser();
  if (!user) return <Navigate to={admin ? "/admin-login" : "/login"} replace />;
  if (admin && user.role !== "admin") return <Navigate to="/dashboard" replace />;
  return children;
}

export default function App() {
  return (
    <>
      <Navbar />
      <main>
        <PageTransition>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/admin-login" element={<AdminLogin />} />
            <Route path="/products" element={<Products />} />
            <Route path="/design" element={<DesignExplanation />} />
            <Route path="/products/:id" element={<ProductDetail />} />
            <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
            <Route path="/admin" element={<Protected admin><AdminDashboard /></Protected>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </PageTransition>
      </main>
      <footer className="footer">
        <strong>KYYCAA STORE</strong>
        {import.meta.env.VITE_SUPPORT_EMAIL && <span>Kontak admin: {import.meta.env.VITE_SUPPORT_EMAIL}</span>}
      </footer>
    </>
  );
}
