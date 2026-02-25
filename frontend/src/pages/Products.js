import React, { useState, useEffect, useCallback } from 'react';
import { useShop } from '../context/ShopContext';
import { productAPI } from '../services/api';
import { toast } from 'react-toastify';
import { FiPlus, FiEdit2, FiTrash2, FiSearch, FiAlertTriangle } from 'react-icons/fi';

function formatMoney(amount, currency = 'FCFA') {
  return `${Number(amount || 0).toLocaleString('fr-FR')} ${currency}`;
}

export default function Products() {
  const { currentShop } = useShop();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [showLowStock, setShowLowStock] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [showCatModal, setShowCatModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [newCat, setNewCat] = useState('');
  const [form, setForm] = useState({
    name: '', description: '', category_id: '', purchase_price: '', selling_price: '', quantity: '', alert_threshold: '5',
  });

  const loadData = useCallback(async () => {
    if (!currentShop) return;
    try {
      setLoading(true);
      const params = {};
      if (search) params.search = search;
      if (filterCategory) params.category_id = filterCategory;
      if (showLowStock) params.low_stock = 'true';

      const [prodRes, catRes] = await Promise.all([
        productAPI.getAll(currentShop.id, params),
        productAPI.getCategories(currentShop.id),
      ]);
      setProducts(prodRes.data.products);
      setCategories(catRes.data.categories);
    } catch (err) {
      toast.error('Erreur de chargement');
    } finally {
      setLoading(false);
    }
  }, [currentShop, search, filterCategory, showLowStock]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', description: '', category_id: '', purchase_price: '', selling_price: '', quantity: '', alert_threshold: '5' });
    setShowModal(true);
  };

  const openEdit = (product) => {
    setEditing(product);
    setForm({
      name: product.name,
      description: product.description || '',
      category_id: product.category_id || '',
      purchase_price: product.purchase_price,
      selling_price: product.selling_price,
      quantity: product.quantity,
      alert_threshold: product.alert_threshold || '5',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = {
        ...form,
        shop_id: currentShop.id,
        purchase_price: parseFloat(form.purchase_price),
        selling_price: parseFloat(form.selling_price),
        quantity: parseInt(form.quantity, 10),
        alert_threshold: parseInt(form.alert_threshold, 10),
        category_id: form.category_id || null,
      };
      if (editing) {
        await productAPI.update(editing.id, data);
        toast.success('Produit mis à jour');
      } else {
        await productAPI.create(data);
        toast.success('Produit créé');
      }
      setShowModal(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer ce produit ?')) return;
    try {
      await productAPI.delete(id);
      toast.success('Produit supprimé');
      loadData();
    } catch (err) {
      toast.error('Erreur de suppression');
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    try {
      await productAPI.createCategory({ shop_id: currentShop.id, name: newCat });
      toast.success('Catégorie créée');
      setNewCat('');
      setShowCatModal(false);
      loadData();
    } catch (err) {
      toast.error('Erreur');
    }
  };

  if (!currentShop) return <div className="empty-state"><h3>Sélectionnez une boutique</h3></div>;

  return (
    <div>
      <div className="page-header">
        <h2>Produits</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => setShowCatModal(true)} className="btn btn-secondary"><FiPlus /> Catégorie</button>
          <button onClick={openCreate} className="btn btn-primary"><FiPlus /> Nouveau produit</button>
        </div>
      </div>

      <div className="filter-bar">
        <div style={{ position: 'relative', flex: 1 }}>
          <FiSearch style={{ position: 'absolute', left: 12, top: 12, color: '#94a3b8' }} />
          <input
            className="search-input"
            style={{ paddingLeft: 36, width: '100%' }}
            placeholder="Rechercher un produit..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="form-control" style={{ width: 200 }} value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
          <option value="">Toutes les catégories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <button className={`btn ${showLowStock ? 'btn-danger' : 'btn-secondary'}`} onClick={() => setShowLowStock(!showLowStock)}>
          <FiAlertTriangle /> Stock faible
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
                  <th>Produit</th>
                  <th>Catégorie</th>
                  <th>Prix d'achat</th>
                  <th>Prix de vente</th>
                  <th>Stock</th>
                  <th>Seuil</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.length === 0 ? (
                  <tr><td colSpan="7" style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>Aucun produit trouvé</td></tr>
                ) : products.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.name}</strong>
                      {p.description && <div style={{ fontSize: 12, color: '#94a3b8' }}>{p.description}</div>}
                    </td>
                    <td><span className="badge badge-info">{p.category_name || '-'}</span></td>
                    <td>{formatMoney(p.purchase_price, currentShop.currency)}</td>
                    <td style={{ fontWeight: 600 }}>{formatMoney(p.selling_price, currentShop.currency)}</td>
                    <td>
                      <span style={{ fontWeight: 700, color: p.quantity <= p.alert_threshold ? '#ef4444' : '#16a34a' }}>
                        {p.quantity}
                      </span>
                    </td>
                    <td>{p.alert_threshold}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button onClick={() => openEdit(p)} className="btn btn-secondary btn-sm"><FiEdit2 /></button>
                        <button onClick={() => handleDelete(p.id)} className="btn btn-danger btn-sm"><FiTrash2 /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>{editing ? 'Modifier le produit' : 'Nouveau produit'}</h3>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Nom</label>
                <input name="name" className="form-control" value={form.name} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea name="description" className="form-control" value={form.description} onChange={handleChange} rows="2" />
              </div>
              <div className="form-group">
                <label>Catégorie</label>
                <select name="category_id" className="form-control" value={form.category_id} onChange={handleChange}>
                  <option value="">Sans catégorie</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Prix d'achat</label>
                  <input name="purchase_price" type="number" className="form-control" value={form.purchase_price} onChange={handleChange} required min="0" />
                </div>
                <div className="form-group">
                  <label>Prix de vente</label>
                  <input name="selling_price" type="number" className="form-control" value={form.selling_price} onChange={handleChange} required min="0" />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Quantité en stock</label>
                  <input name="quantity" type="number" className="form-control" value={form.quantity} onChange={handleChange} required min="0" />
                </div>
                <div className="form-group">
                  <label>Seuil d'alerte</label>
                  <input name="alert_threshold" type="number" className="form-control" value={form.alert_threshold} onChange={handleChange} min="0" />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Annuler</button>
                <button type="submit" className="btn btn-primary">{editing ? 'Modifier' : 'Créer'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showCatModal && (
        <div className="modal-overlay" onClick={() => setShowCatModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Nouvelle catégorie</h3>
            <form onSubmit={handleCreateCategory}>
              <div className="form-group">
                <label>Nom de la catégorie</label>
                <input className="form-control" value={newCat} onChange={(e) => setNewCat(e.target.value)} required />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCatModal(false)}>Annuler</button>
                <button type="submit" className="btn btn-primary">Créer</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
