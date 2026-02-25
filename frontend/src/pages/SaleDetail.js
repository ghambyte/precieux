import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { saleAPI, paymentAPI } from '../services/api';
import { useShop } from '../context/ShopContext';
import { toast } from 'react-toastify';
import { FiArrowLeft, FiDollarSign } from 'react-icons/fi';

function formatMoney(amount, currency = 'FCFA') {
  return `${Number(amount || 0).toLocaleString('fr-FR')} ${currency}`;
}

export default function SaleDetail() {
  const { id } = useParams();
  const { currentShop } = useShop();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showPayment, setShowPayment] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('cash');
  const [payInstallment, setPayInstallment] = useState('');

  useEffect(() => { loadSale(); }, [id]);

  const loadSale = async () => {
    try {
      setLoading(true);
      const res = await saleAPI.getById(id);
      setData(res.data);
    } catch (err) {
      toast.error('Erreur de chargement');
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async (e) => {
    e.preventDefault();
    try {
      await paymentAPI.record({
        sale_id: parseInt(id, 10),
        amount: parseFloat(payAmount),
        payment_method: payMethod,
        installment_id: payInstallment || null,
      });
      toast.success('Paiement enregistré');
      setShowPayment(false);
      setPayAmount('');
      loadSale();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur');
    }
  };

  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (!data) return <div className="empty-state"><h3>Vente non trouvée</h3></div>;

  const { sale, items, payments, installments } = data;
  const currency = currentShop?.currency || 'FCFA';

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link to="/sales" className="btn btn-secondary btn-sm"><FiArrowLeft /></Link>
          <h2>Vente #{sale.id}</h2>
          <span className={`badge ${sale.status === 'completed' ? 'badge-success' : sale.status === 'partial' ? 'badge-warning' : 'badge-danger'}`}>
            {sale.status === 'completed' ? 'Payé' : sale.status === 'partial' ? 'Partiel' : 'En attente'}
          </span>
        </div>
        {parseFloat(sale.remaining_amount) > 0 && (
          <button onClick={() => setShowPayment(true)} className="btn btn-success"><FiDollarSign /> Enregistrer un paiement</button>
        )}
      </div>

      <div className="grid-2" style={{ marginBottom: 24 }}>
        <div className="card">
          <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Détails</h3>
          <table>
            <tbody>
              <tr><td style={{ fontWeight: 600 }}>Client</td><td>{sale.client_name || 'Anonyme'}</td></tr>
              <tr><td style={{ fontWeight: 600 }}>Type</td><td>{sale.sale_type === 'cash' ? 'Comptant' : 'Crédit'}</td></tr>
              <tr><td style={{ fontWeight: 600 }}>Date</td><td>{new Date(sale.created_at).toLocaleString('fr-FR')}</td></tr>
            </tbody>
          </table>
        </div>
        <div className="card">
          <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Montants</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Total</span><strong>{formatMoney(sale.total_amount, currency)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#16a34a' }}>
              <span>Payé</span><strong>{formatMoney(sale.paid_amount, currency)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: parseFloat(sale.remaining_amount) > 0 ? '#ef4444' : '#16a34a', borderTop: '2px solid #e2e8f0', paddingTop: 12 }}>
              <span style={{ fontWeight: 600 }}>Reste à payer</span>
              <strong style={{ fontSize: 20 }}>{formatMoney(sale.remaining_amount, currency)}</strong>
            </div>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Articles</h3>
        <div className="table-container">
          <table>
            <thead>
              <tr><th>Produit</th><th>Prix unitaire</th><th>Quantité</th><th>Total</th></tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>{item.product_name}</td>
                  <td>{formatMoney(item.unit_price, currency)}</td>
                  <td>{item.quantity}</td>
                  <td style={{ fontWeight: 600 }}>{formatMoney(item.total_price, currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {installments.length > 0 && (
        <div className="card" style={{ marginBottom: 24 }}>
          <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Échéancier</h3>
          <div className="table-container">
            <table>
              <thead>
                <tr><th>#</th><th>Date</th><th>Montant</th><th>Payé</th><th>Statut</th></tr>
              </thead>
              <tbody>
                {installments.map((inst, i) => (
                  <tr key={inst.id}>
                    <td>{i + 1}</td>
                    <td>{new Date(inst.due_date).toLocaleDateString('fr-FR')}</td>
                    <td>{formatMoney(inst.amount, currency)}</td>
                    <td>{formatMoney(inst.paid_amount, currency)}</td>
                    <td>
                      <span className={`badge ${inst.status === 'paid' ? 'badge-success' : inst.status === 'overdue' ? 'badge-danger' : 'badge-warning'}`}>
                        {inst.status === 'paid' ? 'Payé' : inst.status === 'overdue' ? 'En retard' : 'En attente'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="card">
        <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Historique des paiements</h3>
        {payments.length === 0 ? (
          <div className="empty-state" style={{ padding: 20 }}>Aucun paiement</div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr><th>Référence</th><th>Montant</th><th>Méthode</th><th>Date</th></tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td style={{ fontFamily: 'monospace', fontSize: 13 }}>{p.reference}</td>
                    <td style={{ fontWeight: 600 }}>{formatMoney(p.amount, currency)}</td>
                    <td>{p.payment_method === 'cash' ? 'Espèces' : p.payment_method === 'mobile_money' ? 'Mobile Money' : p.payment_method}</td>
                    <td>{new Date(p.created_at).toLocaleString('fr-FR')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showPayment && (
        <div className="modal-overlay" onClick={() => setShowPayment(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Enregistrer un paiement</h3>
            <p style={{ color: '#64748b', marginBottom: 16 }}>Reste à payer : <strong style={{ color: '#ef4444' }}>{formatMoney(sale.remaining_amount, currency)}</strong></p>
            <form onSubmit={handlePayment}>
              <div className="form-group">
                <label>Montant ({currency})</label>
                <input type="number" className="form-control" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} max={sale.remaining_amount} min="1" required />
              </div>
              <div className="form-group">
                <label>Mode de paiement</label>
                <select className="form-control" value={payMethod} onChange={(e) => setPayMethod(e.target.value)}>
                  <option value="cash">Espèces</option>
                  <option value="mobile_money">Mobile Money</option>
                  <option value="bank_transfer">Virement bancaire</option>
                </select>
              </div>
              {installments.length > 0 && (
                <div className="form-group">
                  <label>Échéance liée (optionnel)</label>
                  <select className="form-control" value={payInstallment} onChange={(e) => setPayInstallment(e.target.value)}>
                    <option value="">Aucune</option>
                    {installments.filter((i) => i.status !== 'paid').map((i, idx) => (
                      <option key={i.id} value={i.id}>Échéance {idx + 1} - {new Date(i.due_date).toLocaleDateString('fr-FR')} ({formatMoney(i.amount, currency)})</option>
                    ))}
                  </select>
                </div>
              )}
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowPayment(false)}>Annuler</button>
                <button type="submit" className="btn btn-success">Enregistrer</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
