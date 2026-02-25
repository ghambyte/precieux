import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import {
  FiHome, FiPackage, FiUsers, FiShoppingCart,
  FiDollarSign, FiAlertCircle, FiSettings, FiLogOut,
  FiMenu, FiX, FiShield, FiShoppingBag
} from 'react-icons/fi';

export default function Layout() {
  const { user, logout } = useAuth();
  const { shops, currentShop, selectShop } = useShop();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { path: '/', icon: <FiHome />, label: 'Tableau de bord', end: true },
    { path: '/products', icon: <FiPackage />, label: 'Produits' },
    { path: '/clients', icon: <FiUsers />, label: 'Clients' },
    { path: '/sales', icon: <FiShoppingCart />, label: 'Ventes' },
    { path: '/payments', icon: <FiDollarSign />, label: 'Paiements' },
    { path: '/recovery', icon: <FiAlertCircle />, label: 'Recouvrements' },
  ];

  const managementItems = [
    { path: '/shops', icon: <FiShoppingBag />, label: 'Boutiques' },
    { path: '/settings', icon: <FiSettings />, label: 'Paramètres' },
  ];

  return (
    <div className="app-layout">
      <button
        className="btn btn-secondary"
        onClick={() => setSidebarOpen(!sidebarOpen)}
        style={{
          position: 'fixed', top: 12, left: 12, zIndex: 200,
          display: 'none', padding: '8px',
        }}
        id="menu-toggle"
      >
        {sidebarOpen ? <FiX /> : <FiMenu />}
      </button>

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <h1>KALIS</h1>
          <p>Gestion de Stock</p>
        </div>

        {user?.role === 'vendor' && shops.length > 0 && (
          <div style={{ padding: '12px 16px', borderBottom: '1px solid #334155' }}>
            <select
              value={currentShop?.id || ''}
              onChange={(e) => {
                const shop = shops.find((s) => s.id === parseInt(e.target.value, 10));
                if (shop) selectShop(shop);
              }}
              style={{
                width: '100%', padding: '8px 12px', background: '#334155',
                color: 'white', border: '1px solid #475569', borderRadius: '8px',
                fontSize: '13px',
              }}
            >
              {shops.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
        )}

        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-title">Principal</div>
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={() => setSidebarOpen(false)}
              >
                {item.icon}
                {item.label}
              </NavLink>
            ))}
          </div>

          <div className="nav-section">
            <div className="nav-section-title">Gestion</div>
            {managementItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={() => setSidebarOpen(false)}
              >
                {item.icon}
                {item.label}
              </NavLink>
            ))}
            {user?.role === 'super_admin' && (
              <NavLink
                to="/admin"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={() => setSidebarOpen(false)}
              >
                <FiShield />
                Administration
              </NavLink>
            )}
          </div>
        </nav>

        <div className="sidebar-footer">
          <div className="user-info">
            <div className="user-avatar">{user?.name?.charAt(0)?.toUpperCase()}</div>
            <div className="user-details">
              <div className="user-name">{user?.name}</div>
              <div className="user-role">{user?.role === 'super_admin' ? 'Admin' : 'Vendeur'}</div>
            </div>
            <button
              onClick={handleLogout}
              className="nav-link"
              style={{ width: 'auto', padding: '8px' }}
              title="Déconnexion"
            >
              <FiLogOut />
            </button>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>

      <style>{`
        @media (max-width: 768px) {
          #menu-toggle { display: flex !important; }
        }
      `}</style>
    </div>
  );
}
