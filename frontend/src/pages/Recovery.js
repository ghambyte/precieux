import React, { useState, useEffect } from 'react';
import { useShop } from '../context/ShopContext';
import { paymentAPI } from '../services/api';
import { toast } from 'react-toastify';
import { FiAlertCircle, FiPhone } from 'react-icons/fi';

function formatMoney(amount, currency = 'FCFA') {
  return `${Number(amount || 0).toLocaleString('fr-FR')} ${currency}`;
}

export default function Recovery() {
  const { currentShop } = useShop();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (currentShop) loadRecovery();
  }, [currentShop]);

  const loadRecovery = async () => {
    try {
      setLoading(true);
      const res = await paymentAPI.getRecovery(currentShop.id);
      setData(res.data);
    } catch (err) {
      toast.error('Erreur de chargement');
    } finally {
      setLoading(false);
    }
  };

  if (!currentShop) return <div className="empty-state"><h3>Sélectionnez une boutique</h3></div>;
  if (loading) return <div className="loading"><div className="spinner" /></div>;

  const currency = currentShop.currency || 'FCFA';

  return (
    <div>
      <div className="page-header">
        <h2><FiAlertCircle style={{ marginRight: 8 }} />Recouvrements</h2>
      </div>

      <div className="stats-grid">
        <div className="stat-card danger">
          <div className="stat-label">Total à recouvrer</div>
          <div className="stat-value">{formatMoney(data?.total_pending, currency)}</div>
        </div>
        <div className="stat-card warning">
          <div className="stat-label">Échéances en retard</div>
          <div className="stat-value">{data?.overdue_installments || 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Clients endettés</div>
          <div className="stat-value">{data?.clients_in_debt?.length || 0}</div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Clients avec encours</h3>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Client</th>
                <th>Téléphone</th>
                <th>Dette totale</th>
                <th>Contact</th>
              </tr>
            </thead>
            <tbody>
              {(!data?.clients_in_debt || data.clients_in_debt.length === 0) ? (
                <tr><td colSpan="4" style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>Aucun client endetté</td></tr>
              ) : data.clients_in_debt.map((c) => (
                <tr key={c.id}>
                  <td style={{ fontWeight: 600 }}>{c.name}</td>
                  <td>{c.phone || '-'}</td>
                  <td style={{ fontWeight: 700, color: '#ef4444', fontSize: 16 }}>
                    {formatMoney(c.total_debt, currency)}
                  </td>
                  <td>
                    {c.phone && (
                      <a href={`tel:${c.phone}`} className="btn btn-secondary btn-sm">
                        <FiPhone /> Appeler
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
