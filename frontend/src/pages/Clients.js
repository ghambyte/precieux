import React, { useState, useEffect, useCallback } from 'react';
import { useShop } from '../context/ShopContext';
import { clientAPI } from '../services/api';
import { toast } from 'react-toastify';
import { FiPlus, FiEdit2, FiTrash2, FiSearch, FiUser } from 'react-icons/fi';

function formatMoney(amount, currency = 'FCFA') {
  return `${Number(amount || 0).toLocaleString('fr-FR')} ${currency}`;
}

export default function Clients() {
  const { currentShop } = useShop();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '' });

  const loadClients = useCallback(async () => {
    if (!currentShop) return;
    try {
      setLoading(true);
      const res = await clientAPI.getAll(currentShop.id, search ? { search } : {});
      setClients(res.data.clients);
    } catch (err) {
      toast.error('Erreur de chargement');
    } finally {
      setLoading(false);
    }
  }, [currentShop, search]);

  useEffect(() => { loadClients(); }, [loadClients]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', phone: '', email: '', address: '' });
    setShowModal(true);
  };

  const openEdit = (client) => {
    setEditing(client);
    setForm({ name: client.name, phone: client.phone || '', email: client.email || '', address: client.address || '' });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await clientAPI.update(editing.id, form);
        toast.success('Client mis à jour');
      } else {
        await clientAPI.create({ ...form, shop_id: currentShop.id });
        toast.success('Client ajouté');
      }
      setShowModal(false);
      loadClients();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer ce client ?')) return;
    try {
      await clientAPI.delete(id);
      toast.success('Client supprimé');
      loadClients();
    } catch (err) {
      toast.error('Erreur');
    }
  };

  if (!currentShop) return <div className="empty-state"><h3>Sélectionnez une boutique</h3></div>;

  return (
    <div>
      <div className="page-header">
        <h2>Clients</h2>
        <button onClick={openCreate} className="btn btn-primary"><FiPlus /> Nouveau client</button>
      </div>

      <div className="filter-bar">
        <div style={{ position: 'relative', flex: 1 }}>
          <FiSearch style={{ position: 'absolute', left: 12, top: 12, color: '#94a3b8' }} />
          <input
            className="search-input"
            style={{ paddingLeft: 36, width: '100%' }}
            placeholder="Rechercher un client..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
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
                  <th>Email</th>
                  <th>Encours</th>
                  <th>Statut</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {clients.length === 0 ? (
                  <tr><td colSpan="6" style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>Aucun client</td></tr>
                ) : clients.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#dbeafe', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563eb' }}>
                          <FiUser size={14} />
                        </div>
                        <strong>{c.name}</strong>
                      </div>
                    </td>
                    <td>{c.phone || '-'}</td>
                    <td>{c.email || '-'}</td>
                    <td style={{ fontWeight: 600, color: parseFloat(c.outstanding_amount) > 0 ? '#ef4444' : '#16a34a' }}>
                      {formatMoney(c.outstanding_amount, currentShop.currency)}
                    </td>
                    <td>
                      <span className={`badge ${c.status === 'a_jour' ? 'badge-success' : 'badge-danger'}`}>
                        {c.status === 'a_jour' ? 'À jour' : 'En retard'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button onClick={() => openEdit(c)} className="btn btn-secondary btn-sm"><FiEdit2 /></button>
                        <button onClick={() => handleDelete(c.id)} className="btn btn-danger btn-sm"><FiTrash2 /></button>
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
            <h3>{editing ? 'Modifier le client' : 'Nouveau client'}</h3>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Nom</label>
                <input name="name" className="form-control" value={form.name} onChange={handleChange} required />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Téléphone</label>
                  <input name="phone" className="form-control" value={form.phone} onChange={handleChange} />
                </div>
                <div className="form-group">
                  <label>Email</label>
                  <input name="email" type="email" className="form-control" value={form.email} onChange={handleChange} />
                </div>
              </div>
              <div className="form-group">
                <label>Adresse</label>
                <textarea name="address" className="form-control" value={form.address} onChange={handleChange} rows="2" />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Annuler</button>
                <button type="submit" className="btn btn-primary">{editing ? 'Modifier' : 'Ajouter'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
