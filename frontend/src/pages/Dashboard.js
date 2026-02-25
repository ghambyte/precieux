import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useShop } from '../context/ShopContext';
import { dashboardAPI } from '../services/api';
import { FiTrendingUp, FiPackage, FiUsers, FiAlertTriangle, FiShoppingCart } from 'react-icons/fi';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

function formatMoney(amount, currency = 'FCFA') {
  return `${Number(amount || 0).toLocaleString('fr-FR')} ${currency}`;
}

export default function Dashboard() {
  const { currentShop } = useShop();
  const [data, setData] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (currentShop) loadDashboard();
  }, [currentShop]);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const [overview, chart] = await Promise.all([
        dashboardAPI.getOverview(currentShop.id),
        dashboardAPI.getChart(currentShop.id, 'daily'),
      ]);
      setData(overview.data);
      setChartData(chart.data.data || []);
    } catch (err) {
      console.error('Dashboard error:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!currentShop) {
    return (
      <div className="empty-state">
        <h3>Bienvenue sur KALIS</h3>
        <p>Créez votre première boutique pour commencer</p>
        <Link to="/shops" className="btn btn-primary" style={{ marginTop: 16 }}>
          Créer une boutique
        </Link>
      </div>
    );
  }

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  const currency = currentShop.currency || 'FCFA';

  return (
    <div>
      <div className="page-header">
        <h2>Tableau de bord</h2>
        <span style={{ color: '#64748b', fontSize: 14 }}>{currentShop.name}</span>
      </div>

      <div className="stats-grid">
        <div className="stat-card highlight">
          <div className="stat-label">Chiffre d'affaires du jour</div>
          <div className="stat-value">{formatMoney(data?.revenue?.today, currency)}</div>
          <div className="stat-sub">Semaine: {formatMoney(data?.revenue?.week, currency)}</div>
        </div>
        <div className="stat-card">
          <FiTrendingUp style={{ fontSize: 20, color: '#2563eb', marginBottom: 8 }} />
          <div className="stat-label">CA du mois</div>
          <div className="stat-value">{formatMoney(data?.revenue?.month, currency)}</div>
          <div className="stat-sub">{data?.sales_count || 0} ventes au total</div>
        </div>
        <div className="stat-card warning">
          <div className="stat-label">En attente de recouvrement</div>
          <div className="stat-value">{formatMoney(data?.pending_recovery, currency)}</div>
        </div>
        <div className="stat-card">
          <FiPackage style={{ fontSize: 20, color: '#10b981', marginBottom: 8 }} />
          <div className="stat-label">Valeur du stock</div>
          <div className="stat-value">{formatMoney(data?.stock_value, currency)}</div>
        </div>
        <div className="stat-card">
          <FiUsers style={{ fontSize: 20, color: '#8b5cf6', marginBottom: 8 }} />
          <div className="stat-label">Clients actifs</div>
          <div className="stat-value">{data?.active_clients || 0}</div>
        </div>
        {data?.low_stock_count > 0 && (
          <div className="stat-card danger">
            <FiAlertTriangle style={{ fontSize: 20, color: '#ef4444', marginBottom: 8 }} />
            <div className="stat-label">Stock faible</div>
            <div className="stat-value">{data.low_stock_count} produit(s)</div>
          </div>
        )}
      </div>

      <div className="grid-2" style={{ marginBottom: 24 }}>
        <div className="card">
          <h3 style={{ marginBottom: 16, fontSize: 16, fontWeight: 600 }}>Ventes (30 derniers jours)</h3>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(value) => formatMoney(value, currency)} />
                <Bar dataKey="total" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state" style={{ padding: 20 }}>Aucune donnée</div>
          )}
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 16, fontSize: 16, fontWeight: 600 }}>Produits les plus vendus</h3>
          {data?.top_products?.length > 0 ? (
            <table>
              <thead>
                <tr>
                  <th>Produit</th>
                  <th>Quantité</th>
                  <th>Revenus</th>
                </tr>
              </thead>
              <tbody>
                {data.top_products.map((p, i) => (
                  <tr key={i}>
                    <td>{p.name}</td>
                    <td>{p.total_sold}</td>
                    <td>{formatMoney(p.total_revenue, currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty-state" style={{ padding: 20 }}>Aucune vente</div>
          )}
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3 style={{ fontSize: 16, fontWeight: 600 }}>
            <FiShoppingCart style={{ marginRight: 8 }} />
            Ventes récentes
          </h3>
          <Link to="/sales" className="btn btn-secondary btn-sm">Voir tout</Link>
        </div>
        {data?.recent_sales?.length > 0 ? (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Client</th>
                  <th>Type</th>
                  <th>Montant</th>
                  <th>Statut</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {data.recent_sales.map((sale) => (
                  <tr key={sale.id}>
                    <td><Link to={`/sales/${sale.id}`} style={{ color: '#2563eb', fontWeight: 600 }}>#{sale.id}</Link></td>
                    <td>{sale.client_name || 'Client anonyme'}</td>
                    <td><span className={`badge ${sale.sale_type === 'cash' ? 'badge-info' : 'badge-warning'}`}>{sale.sale_type === 'cash' ? 'Comptant' : 'Crédit'}</span></td>
                    <td style={{ fontWeight: 600 }}>{formatMoney(sale.total_amount, currency)}</td>
                    <td>
                      <span className={`badge ${sale.status === 'completed' ? 'badge-success' : sale.status === 'partial' ? 'badge-warning' : 'badge-danger'}`}>
                        {sale.status === 'completed' ? 'Payé' : sale.status === 'partial' ? 'Partiel' : 'En attente'}
                      </span>
                    </td>
                    <td>{new Date(sale.created_at).toLocaleDateString('fr-FR')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state" style={{ padding: 20 }}>Aucune vente enregistrée</div>
        )}
      </div>
    </div>
  );
}
