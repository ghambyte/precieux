import React, { useState, useEffect } from 'react';
import { useShop } from '../context/ShopContext';
import { paymentAPI } from '../services/api';
import { toast } from 'react-toastify';
import { FiClock, FiAlertTriangle } from 'react-icons/fi';

function formatMoney(amount, currency = 'FCFA') {
  return `${Number(amount || 0).toLocaleString('fr-FR')} ${currency}`;
}

export default function Payments() {
  const { currentShop } = useShop();
  const [tab, setTab] = useState('upcoming');
  const [upcoming, setUpcoming] = useState([]);
  const [overdue, setOverdue] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (currentShop) loadData();
  }, [currentShop]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [upRes, ovRes] = await Promise.all([
        paymentAPI.getUpcoming(currentShop.id, 30),
        paymentAPI.getOverdue(currentShop.id),
      ]);
      setUpcoming(upRes.data.installments);
      setOverdue(ovRes.data.installments);
    } catch (err) {
      toast.error('Erreur de chargement');
    } finally {
      setLoading(false);
    }
  };

  if (!currentShop) return <div className="empty-state"><h3>Sélectionnez une boutique</h3></div>;

  const currency = currentShop.currency || 'FCFA';
  const currentList = tab === 'upcoming' ? upcoming : overdue;

  return (
    <div>
      <div className="page-header">
        <h2>Paiements & Échéances</h2>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        <button
          onClick={() => setTab('upcoming')}
          className={`btn ${tab === 'upcoming' ? 'btn-primary' : 'btn-secondary'}`}
        >
          <FiClock /> À venir ({upcoming.length})
        </button>
        <button
          onClick={() => setTab('overdue')}
          className={`btn ${tab === 'overdue' ? 'btn-danger' : 'btn-secondary'}`}
          style={tab === 'overdue' ? { background: '#ef4444', color: 'white' } : {}}
        >
          <FiAlertTriangle /> En retard ({overdue.length})
        </button>
      </div>

      {loading ? (
        <div className="loading"><div className="spinner" /></div>
      ) : (
        <div className="card">
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Téléphone</th>
                  <th>Vente #</th>
                  <th>Montant</th>
                  <th>Payé</th>
                  <th>Date d'échéance</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {currentList.length === 0 ? (
                  <tr><td colSpan="7" style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>
                    {tab === 'upcoming' ? 'Aucune échéance à venir' : 'Aucune échéance en retard'}
                  </td></tr>
                ) : currentList.map((i) => (
                  <tr key={i.id}>
                    <td style={{ fontWeight: 600 }}>{i.client_name || 'Anonyme'}</td>
                    <td>{i.client_phone || '-'}</td>
                    <td><a href={`/sales/${i.sale_id}`} style={{ color: '#2563eb', fontWeight: 600 }}>#{i.sale_id}</a></td>
                    <td style={{ fontWeight: 600 }}>{formatMoney(i.amount, currency)}</td>
                    <td>{formatMoney(i.paid_amount, currency)}</td>
                    <td>{new Date(i.due_date).toLocaleDateString('fr-FR')}</td>
                    <td>
                      <span className={`badge ${i.status === 'paid' ? 'badge-success' : i.status === 'overdue' ? 'badge-danger' : 'badge-warning'}`}>
                        {i.status === 'paid' ? 'Payé' : i.status === 'overdue' ? 'En retard' : 'En attente'}
                      </span>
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
