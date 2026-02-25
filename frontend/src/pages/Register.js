import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      return setError('Les mots de passe ne correspondent pas');
    }
    setLoading(true);
    try {
      await register(form.name, form.email, form.phone, form.password);
    } catch (err) {
      setError(err.response?.data?.error || 'Erreur lors de l\'inscription');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1>KALIS</h1>
        <p className="subtitle">Créez votre compte vendeur</p>
        {error && <div className="error-msg">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Nom complet</label>
            <input type="text" name="name" className="form-control" value={form.name} onChange={handleChange} placeholder="Votre nom" required />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input type="email" name="email" className="form-control" value={form.email} onChange={handleChange} placeholder="votre@email.com" required />
          </div>
          <div className="form-group">
            <label>Téléphone</label>
            <input type="tel" name="phone" className="form-control" value={form.phone} onChange={handleChange} placeholder="+221 7X XXX XX XX" />
          </div>
          <div className="form-group">
            <label>Mot de passe</label>
            <input type="password" name="password" className="form-control" value={form.password} onChange={handleChange} placeholder="Minimum 6 caractères" required minLength={6} />
          </div>
          <div className="form-group">
            <label>Confirmer le mot de passe</label>
            <input type="password" name="confirmPassword" className="form-control" value={form.confirmPassword} onChange={handleChange} placeholder="Confirmez votre mot de passe" required />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Inscription...' : 'S\'inscrire'}
          </button>
        </form>
        <p className="link">
          Déjà un compte ? <Link to="/login">Se connecter</Link>
        </p>
      </div>
    </div>
  );
}
