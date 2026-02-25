import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useShop } from '../context/ShopContext';
import { productAPI, clientAPI, saleAPI } from '../services/api';
import { toast } from 'react-toastify';
import { FiPlus, FiTrash2, FiShoppingCart } from 'react-icons/fi';

function formatMoney(amount, currency = 'FCFA') {
  return `${Number(amount || 0).toLocaleString('fr-FR')} ${currency}`;
}

export default function NewSale() {
  const { currentShop } = useShop();
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [clients, setClients] = useState([]);
  const [saleType, setSaleType] = useState('cash');
  const [clientId, setClientId] = useState('');
  const [items, setItems] = useState([]);
  const [downPayment, setDownPayment] = useState('');
  const [numInstallments, setNumInstallments] = useState('3');
  const [firstDueDate, setFirstDueDate] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (currentShop) {
      Promise.all([
        productAPI.getAll(currentShop.id),
        clientAPI.getAll(currentShop.id),
      ]).then(([prodRes, clientRes]) => {
        setProducts(prodRes.data.products);
        setClients(clientRes.data.clients);
      });
    }
  }, [currentShop]);

  const addItem = () => {
    setItems([...items, { product_id: '', quantity: 1 }]);
  };

  const updateItem = (index, field, value) => {
    const updated = [...items];
    updated[index][field] = value;
    setItems(updated);
  };

  const removeItem = (index) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const getProduct = (id) => products.find((p) => p.id === parseInt(id, 10));

  const total = items.reduce((sum, item) => {
    const product = getProduct(item.product_id);
    return sum + (product ? product.selling_price * item.quantity : 0);
  }, 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (items.length === 0) return toast.error('Ajoutez au moins un produit');

    const saleItems = items.map((item) => ({
      product_id: parseInt(item.product_id, 10),
      quantity: parseInt(item.quantity, 10),
    }));

    // Validate
    for (const item of saleItems) {
      const product = getProduct(item.product_id);
      if (!product) return toast.error('Sélectionnez un produit valide');
      if (item.quantity > product.quantity) return toast.error(`Stock insuffisant pour ${product.name}`);
    }

    setLoading(true);
    try {
      if (saleType === 'cash') {
        await saleAPI.createCash({
          shop_id: currentShop.id,
          client_id: clientId || null,
          items: saleItems,
        });
      } else {
        if (!clientId) return toast.error('Sélectionnez un client pour une vente à crédit');
        await saleAPI.createInstallment({
          shop_id: currentShop.id,
          client_id: parseInt(clientId, 10),
          items: saleItems,
          down_payment: parseFloat(downPayment) || 0,
          num_installments: parseInt(numInstallments, 10),
          first_due_date: firstDueDate || null,
        });
      }
      toast.success('Vente enregistrée !');
      navigate('/sales');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur');
    } finally {
      setLoading(false);
    }
  };

  if (!currentShop) return <div className="empty-state"><h3>Sélectionnez une boutique</h3></div>;

  const currency = currentShop.currency || 'FCFA';

  return (
    <div>
      <div className="page-header">
        <h2><FiShoppingCart style={{ marginRight: 8 }} />Nouvelle vente</h2>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid-2">
          <div className="card">
            <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Informations</h3>
            <div className="form-group">
              <label>Type de vente</label>
              <select className="form-control" value={saleType} onChange={(e) => setSaleType(e.target.value)}>
                <option value="cash">Vente comptant</option>
                <option value="installment">Vente à crédit</option>
              </select>
            </div>
            <div className="form-group">
              <label>Client {saleType === 'installment' && '*'}</label>
              <select className="form-control" value={clientId} onChange={(e) => setClientId(e.target.value)} required={saleType === 'installment'}>
                <option value="">Client anonyme</option>
                {clients.map((c) => <option key={c.id} value={c.id}>{c.name} {c.phone ? `(${c.phone})` : ''}</option>)}
              </select>
            </div>

            {saleType === 'installment' && (
              <>
                <div className="form-group">
                  <label>Acompte initial ({currency})</label>
                  <input type="number" className="form-control" value={downPayment} onChange={(e) => setDownPayment(e.target.value)} min="0" />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Nombre d'échéances</label>
                    <input type="number" className="form-control" value={numInstallments} onChange={(e) => setNumInstallments(e.target.value)} min="1" required />
                  </div>
                  <div className="form-group">
                    <label>Première échéance</label>
                    <input type="date" className="form-control" value={firstDueDate} onChange={(e) => setFirstDueDate(e.target.value)} />
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: 16, fontWeight: 600 }}>Produits</h3>
              <button type="button" onClick={addItem} className="btn btn-secondary btn-sm"><FiPlus /> Ajouter</button>
            </div>

            {items.length === 0 ? (
              <div className="empty-state" style={{ padding: 20 }}>
                <p>Ajoutez des produits à la vente</p>
              </div>
            ) : (
              <div>
                {items.map((item, index) => {
                  const product = getProduct(item.product_id);
                  return (
                    <div key={index} style={{ display: 'flex', gap: 8, marginBottom: 12, alignItems: 'flex-end' }}>
                      <div style={{ flex: 2 }}>
                        {index === 0 && <label style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>Produit</label>}
                        <select className="form-control" value={item.product_id} onChange={(e) => updateItem(index, 'product_id', e.target.value)} required>
                          <option value="">Sélectionner</option>
                          {products.map((p) => <option key={p.id} value={p.id}>{p.name} (stock: {p.quantity})</option>)}
                        </select>
                      </div>
                      <div style={{ flex: 1 }}>
                        {index === 0 && <label style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>Qté</label>}
                        <input type="number" className="form-control" value={item.quantity} onChange={(e) => updateItem(index, 'quantity', e.target.value)} min="1" max={product?.quantity || 999} required />
                      </div>
                      <div style={{ flex: 1, textAlign: 'right' }}>
                        {index === 0 && <label style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>Sous-total</label>}
                        <div style={{ padding: '10px 0', fontWeight: 600 }}>
                          {product ? formatMoney(product.selling_price * item.quantity, currency) : '-'}
                        </div>
                      </div>
                      <button type="button" onClick={() => removeItem(index)} className="btn btn-danger btn-sm" style={{ marginBottom: 2 }}>
                        <FiTrash2 />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <div style={{ borderTop: '2px solid #e2e8f0', marginTop: 16, paddingTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 16, fontWeight: 600 }}>Total</span>
              <span style={{ fontSize: 24, fontWeight: 700, color: '#2563eb' }}>{formatMoney(total, currency)}</span>
            </div>

            {saleType === 'installment' && downPayment && (
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, color: '#64748b' }}>
                <span>Reste à payer</span>
                <span style={{ fontWeight: 600, color: '#ef4444' }}>
                  {formatMoney(total - (parseFloat(downPayment) || 0), currency)}
                </span>
              </div>
            )}
          </div>
        </div>

        <div style={{ marginTop: 24, display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
          <button type="button" onClick={() => navigate('/sales')} className="btn btn-secondary">Annuler</button>
          <button type="submit" className="btn btn-primary" disabled={loading || items.length === 0}>
            {loading ? 'Enregistrement...' : 'Enregistrer la vente'}
          </button>
        </div>
      </form>
    </div>
  );
}
