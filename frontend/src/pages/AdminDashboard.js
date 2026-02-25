import React, { useState, useEffect } from 'react';
import { adminAPI } from '../services/api';
import { toast } from 'react-toastify';
import { FiUsers, FiShoppingBag, FiToggleLeft, FiToggleRight } from 'react-icons/fi';

function formatMoney(amount) {
  return `${Number(amount || 0).toLocaleString('fr-FR')} FCFA`;
}

export default function AdminDashboard() {
  const [tab, setTab] = useState('stats');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [statsRes, usersRes, shopsRes] = await Promise.all([
        adminAPI.getStats(),
        adminAPI.getUsers(),
        adminAPI.getShops(),
      ]);
      setStats(statsRes.data.stats);
      setUsers(usersRes.data.users);
      setShops(shopsRes.data.shops);
    } catch (err) {
      toast.error('Erreur de chargement');
    } finally {
      setLoading(false);
    }
  };

  const toggleUser = async (id) => {
    try {
      const res = await adminAPI.toggleUser(id);
      toast.success(res.data.message);
      loadData();
    } catch (err) {
      toast.error('Erreur');
    }
  };

  const toggleShop = async (id) => {
    try {
      const res = await adminAPI.toggleShop(id);
      toast.success(res.data.message);
      loadData();
    } catch (err) {
      toast.error('Erreur');
    }
  };

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <h2>Administration</h2>
      </div>

      <div className="stats-grid">
        <div className="stat-card highlight">
          <div className="stat-label">Vendeurs</div>
          <div className="stat-value">{stats?.vendors || 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Boutiques</div>
          <div className="stat-value">{stats?.shops || 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total des ventes</div>
          <div className="stat-value">{formatMoney(stats?.total_sales)}</div>
        </div>
        <div className="stat-card warning">
          <div className="stat-label">Impayés</div>
          <div className="stat-value">{formatMoney(stats?.total_pending)}</div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        <button onClick={() => setTab('stats')} className={`btn ${tab === 'stats' ? 'btn-primary' : 'btn-secondary'}`}>Statistiques</button>
        <button onClick={() => setTab('users')} className={`btn ${tab === 'users' ? 'btn-primary' : 'btn-secondary'}`}><FiUsers /> Utilisateurs</button>
        <button onClick={() => setTab('shops')} className={`btn ${tab === 'shops' ? 'btn-primary' : 'btn-secondary'}`}><FiShoppingBag /> Boutiques</button>
      </div>

      {tab === 'users' && (
        <div className="card">
          <div className="table-container">
            <table>
              <thead>
                <tr><th>Nom</th><th>Email</th><th>Rôle</th><th>Statut</th><th>Inscription</th><th>Action</th></tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td style={{ fontWeight: 600 }}>{u.name}</td>
                    <td>{u.email}</td>
                    <td><span className={`badge ${u.role === 'super_admin' ? 'badge-info' : 'badge-success'}`}>{u.role === 'super_admin' ? 'Admin' : 'Vendeur'}</span></td>
                    <td><span className={`badge ${u.is_active ? 'badge-success' : 'badge-danger'}`}>{u.is_active ? 'Actif' : 'Suspendu'}</span></td>
                    <td>{new Date(u.created_at).toLocaleDateString('fr-FR')}</td>
                    <td>
                      {u.role !== 'super_admin' && (
                        <button onClick={() => toggleUser(u.id)} className="btn btn-secondary btn-sm">
                          {u.is_active ? <FiToggleRight /> : <FiToggleLeft />}
                          {u.is_active ? ' Suspendre' : ' Activer'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'shops' && (
        <div className="card">
          <div className="table-container">
            <table>
              <thead>
                <tr><th>Boutique</th><th>Propriétaire</th><th>Adresse</th><th>Devise</th><th>Statut</th><th>Action</th></tr>
              </thead>
              <tbody>
                {shops.map((s) => (
                  <tr key={s.id}>
                    <td style={{ fontWeight: 600 }}>{s.name}</td>
                    <td>{s.owner_name} ({s.owner_email})</td>
                    <td>{s.address || '-'}</td>
                    <td>{s.currency}</td>
                    <td><span className={`badge ${s.is_active ? 'badge-success' : 'badge-danger'}`}>{s.is_active ? 'Active' : 'Suspendue'}</span></td>
                    <td>
                      <button onClick={() => toggleShop(s.id)} className="btn btn-secondary btn-sm">
                        {s.is_active ? <FiToggleRight /> : <FiToggleLeft />}
                        {s.is_active ? ' Suspendre' : ' Valider'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'stats' && (
        <div className="card">
          <div className="empty-state">
            <h3>Statistiques globales</h3>
            <p>La plateforme compte {stats?.vendors} vendeurs et {stats?.shops} boutiques</p>
            <p>Volume total des ventes : {formatMoney(stats?.total_sales)}</p>
          </div>
        </div>
      )}
    </div>
  );
}
