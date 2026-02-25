import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/api';
import { toast } from 'react-toastify';
import { FiUser, FiLock } from 'react-icons/fi';

export default function Settings() {
  const { user } = useAuth();
  const [tab, setTab] = useState('profile');
  const [profile, setProfile] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [passwords, setPasswords] = useState({ current_password: '', new_password: '', confirm: '' });

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    try {
      await authAPI.updateProfile(profile);
      toast.success('Profil mis à jour');
    } catch (err) {
      toast.error('Erreur');
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwords.new_password !== passwords.confirm) {
      return toast.error('Les mots de passe ne correspondent pas');
    }
    try {
      await authAPI.changePassword({
        current_password: passwords.current_password,
        new_password: passwords.new_password,
      });
      toast.success('Mot de passe modifié');
      setPasswords({ current_password: '', new_password: '', confirm: '' });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur');
    }
  };

  return (
    <div>
      <div className="page-header">
        <h2>Paramètres</h2>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        <button onClick={() => setTab('profile')} className={`btn ${tab === 'profile' ? 'btn-primary' : 'btn-secondary'}`}>
          <FiUser /> Profil
        </button>
        <button onClick={() => setTab('password')} className={`btn ${tab === 'password' ? 'btn-primary' : 'btn-secondary'}`}>
          <FiLock /> Mot de passe
        </button>
      </div>

      {tab === 'profile' ? (
        <div className="card" style={{ maxWidth: 500 }}>
          <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Mon profil</h3>
          <form onSubmit={handleProfileSubmit}>
            <div className="form-group">
              <label>Email</label>
              <input className="form-control" value={user?.email || ''} disabled style={{ background: '#f1f5f9' }} />
            </div>
            <div className="form-group">
              <label>Nom</label>
              <input className="form-control" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Téléphone</label>
              <input className="form-control" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary">Enregistrer</button>
          </form>
        </div>
      ) : (
        <div className="card" style={{ maxWidth: 500 }}>
          <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Changer le mot de passe</h3>
          <form onSubmit={handlePasswordSubmit}>
            <div className="form-group">
              <label>Mot de passe actuel</label>
              <input type="password" className="form-control" value={passwords.current_password} onChange={(e) => setPasswords({ ...passwords, current_password: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Nouveau mot de passe</label>
              <input type="password" className="form-control" value={passwords.new_password} onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })} required minLength={6} />
            </div>
            <div className="form-group">
              <label>Confirmer</label>
              <input type="password" className="form-control" value={passwords.confirm} onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })} required />
            </div>
            <button type="submit" className="btn btn-primary">Modifier le mot de passe</button>
          </form>
        </div>
      )}
    </div>
  );
}
