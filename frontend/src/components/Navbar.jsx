import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiHome, FiShoppingBag, FiShoppingCart, FiPackage, FiGrid, FiTruck, FiLogOut, FiMenu, FiX, FiUser } from 'react-icons/fi';

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/');

  const customerLinks = [
    { to: '/', icon: <FiHome />, label: 'Home' },
    { to: '/products', icon: <FiShoppingBag />, label: 'Products' },
    { to: '/cart', icon: <FiShoppingCart />, label: 'Cart' },
    { to: '/orders', icon: <FiPackage />, label: 'My Orders' },
  ];

  const adminLinks = [
    { to: '/admin', icon: <FiGrid />, label: 'Dashboard' },
    { to: '/admin/products', icon: <FiShoppingBag />, label: 'Products' },
    { to: '/admin/orders', icon: <FiPackage />, label: 'Orders' },
  ];

  const riderLinks = [
    { to: '/rider', icon: <FiTruck />, label: 'Deliveries' },
  ];

  let links = customerLinks;
  if (user?.role === 'admin') links = adminLinks;
  if (user?.role === 'rider') links = riderLinks;

  return (
    <nav className="navbar" id="main-navbar">
      <div className="container">
        <Link to={user?.role === 'admin' ? '/admin' : user?.role === 'rider' ? '/rider' : '/'} className="navbar-brand">
          <span className="brand-icon">🐾</span>
          Nico<span className="brand-accent">Petshop</span>
        </Link>

        <button className="nav-toggle" onClick={() => setOpen(!open)} aria-label="Toggle navigation">
          {open ? <FiX /> : <FiMenu />}
        </button>

        <div className={`navbar-links ${open ? 'open' : ''}`}>
          {user ? (
            <>
              {links.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`nav-link ${isActive(link.to) && (link.to !== '/' || location.pathname === '/') ? 'active' : ''}`}
                  onClick={() => setOpen(false)}
                >
                  {link.icon} {link.label}
                </Link>
              ))}
              <span className="nav-link" style={{ cursor: 'default', opacity: 0.7 }}>
                <FiUser /> {user.name}
              </span>
              <button className="nav-link nav-btn-logout" onClick={handleLogout}>
                <FiLogOut /> Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className={`nav-link ${isActive('/login') ? 'active' : ''}`} onClick={() => setOpen(false)}>
                Login
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm" onClick={() => setOpen(false)}>
                Sign Up
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
