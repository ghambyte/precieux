import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useShop } from '../context/ShopContext';
import { saleAPI } from '../services/api';
import { toast } from 'react-toastify';
import { FiPlus, FiEye } from 'react-icons/fi';

function formatMoney(amount, currency = 'FCFA') {
  return `${Number(amount || 0).toLocaleString('fr-FR')} ${currency}`;
}

export default function Sales() {
  const { currentShop } = useShop();
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const loadSales = useCallback(async () => {
    if (!currentShop) return;
    try {
      setLoading(true);
      const params = {};
      if (filterType) params.sale_type = filterType;
      if (filterStatus) params.status = filterStatus;
      const res = await saleAPI.getAll(currentShop.id, params);
      setSales(res.data.sales);
    } catch (err) {
      toast.error('Erreur de chargement');
    } finally {
      setLoading(false);
    }
  }, [currentShop, filterType, filterStatus]);

  useEffect(() => { loadSales(); }, [loadSales]);

  if (!currentShop) return <div className="empty-state"><h3>Sélectionnez une boutique</h3></div>;

  const currency = currentShop.currency || 'FCFA';

  return (
    <div>
      <div className="page-header">
        <h2>Ventes</h2>
        <Link to="/sales/new" className="btn btn-primary"><FiPlus /> Nouvelle vente</Link>
      </div>

      <div className="filter-bar">
        <select className="form-control" style={{ width: 180 }} value={filterType} onChange={(e) => setFilterType(e.target.value)}>
          <option value="">Tous les types</option>
          <option value="cash">Comptant</option>
          <option value="installment">Crédit</option>
        </select>
        <select className="form-control" style={{ width: 180 }} value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="">Tous les statuts</option>
          <option value="completed">Payé</option>
          <option value="partial">Partiel</option>
          <option value="pending">En attente</option>
        </select>
      </div>

      {loading ? (
        <div className="loading"><div className="spinner" /></div>
      ) : (
        <div className="card">
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Client</th>
                  <th>Type</th>
                  <th>Total</th>
                  <th>Payé</th>
                  <th>Reste</th>
                  <th>Statut</th>
                  <th>Date</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {sales.length === 0 ? (
                  <tr><td colSpan="9" style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>Aucune vente</td></tr>
                ) : sales.map((s) => (
                  <tr key={s.id}>
                    <td style={{ fontWeight: 600 }}>#{s.id}</td>
                    <td>{s.client_name || 'Anonyme'}</td>
                    <td><span className={`badge ${s.sale_type === 'cash' ? 'badge-info' : 'badge-warning'}`}>{s.sale_type === 'cash' ? 'Comptant' : 'Crédit'}</span></td>
                    <td style={{ fontWeight: 600 }}>{formatMoney(s.total_amount, currency)}</td>
                    <td style={{ color: '#16a34a' }}>{formatMoney(s.paid_amount, currency)}</td>
                    <td style={{ color: parseFloat(s.remaining_amount) > 0 ? '#ef4444' : '#16a34a', fontWeight: 600 }}>
                      {formatMoney(s.remaining_amount, currency)}
                    </td>
                    <td>
                      <span className={`badge ${s.status === 'completed' ? 'badge-success' : s.status === 'partial' ? 'badge-warning' : 'badge-danger'}`}>
                        {s.status === 'completed' ? 'Payé' : s.status === 'partial' ? 'Partiel' : 'En attente'}
                      </span>
                    </td>
                    <td>{new Date(s.created_at).toLocaleDateString('fr-FR')}</td>
                    <td>
                      <Link to={`/sales/${s.id}`} className="btn btn-secondary btn-sm"><FiEye /></Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
