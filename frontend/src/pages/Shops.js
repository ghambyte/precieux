import React, { useState } from 'react';
import { useShop } from '../context/ShopContext';
import { shopAPI } from '../services/api';
import { toast } from 'react-toastify';
import { FiPlus, FiEdit2, FiTrash2, FiCheck } from 'react-icons/fi';

export default function Shops() {
  const { shops, currentShop, selectShop, loadShops } = useShop();
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', address: '', phone: '', currency: 'FCFA' });

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', address: '', phone: '', currency: 'FCFA' });
    setShowModal(true);
  };

  const openEdit = (shop) => {
    setEditing(shop);
    setForm({ name: shop.name, address: shop.address || '', phone: shop.phone || '', currency: shop.currency || 'FCFA' });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await shopAPI.update(editing.id, form);
        toast.success('Boutique mise à jour');
      } else {
        await shopAPI.create(form);
        toast.success('Boutique créée');
      }
      setShowModal(false);
      loadShops();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer cette boutique ?')) return;
    try {
      await shopAPI.delete(id);
      toast.success('Boutique supprimée');
      loadShops();
    } catch (err) {
      toast.error('Erreur');
    }
  };

  return (
    <div>
      <div className="page-header">
        <h2>Mes Boutiques</h2>
        <button onClick={openCreate} className="btn btn-primary"><FiPlus /> Nouvelle boutique</button>
      </div>

      <div className="stats-grid">
        {shops.length === 0 ? (
          <div className="card" style={{ gridColumn: '1 / -1' }}>
            <div className="empty-state">
              <h3>Aucune boutique</h3>
              <p>Créez votre première boutique pour commencer</p>
            </div>
          </div>
        ) : shops.map((shop) => (
          <div key={shop.id} className="card" style={{ border: currentShop?.id === shop.id ? '2px solid #2563eb' : undefined }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 700 }}>{shop.name}</h3>
                {currentShop?.id === shop.id && <span className="badge badge-info" style={{ marginTop: 4 }}>Active</span>}
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                <button onClick={() => openEdit(shop)} className="btn btn-secondary btn-sm"><FiEdit2 /></button>
                <button onClick={() => handleDelete(shop.id)} className="btn btn-danger btn-sm"><FiTrash2 /></button>
              </div>
            </div>
            <div style={{ fontSize: 14, color: '#64748b', marginBottom: 12 }}>
              {shop.address && <div>{shop.address}</div>}
              {shop.phone && <div>{shop.phone}</div>}
              <div>Devise: {shop.currency}</div>
            </div>
            {currentShop?.id !== shop.id && (
              <button onClick={() => selectShop(shop)} className="btn btn-primary btn-sm" style={{ width: '100%' }}>
                <FiCheck /> Sélectionner
              </button>
            )}
          </div>
        ))}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>{editing ? 'Modifier la boutique' : 'Nouvelle boutique'}</h3>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Nom de la boutique</label>
                <input name="name" className="form-control" value={form.name} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Adresse</label>
                <input name="address" className="form-control" value={form.address} onChange={handleChange} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Téléphone</label>
                  <input name="phone" className="form-control" value={form.phone} onChange={handleChange} />
                </div>
                <div className="form-group">
                  <label>Devise</label>
                  <select name="currency" className="form-control" value={form.currency} onChange={handleChange}>
                    <option value="FCFA">FCFA</option>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="GNF">GNF</option>
                  </select>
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
    </div>
  );
}
