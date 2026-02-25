import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('kalis_token');
    const savedUser = localStorage.getItem('kalis_user');
    if (token && savedUser) {
      setUser(JSON.parse(savedUser));
      authAPI.getProfile()
        .then((res) => {
          setUser(res.data.user);
          localStorage.setItem('kalis_user', JSON.stringify(res.data.user));
        })
        .catch(() => {
          localStorage.removeItem('kalis_token');
          localStorage.removeItem('kalis_user');
          setUser(null);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email, password) => {
    const res = await authAPI.login({ email, password });
    const { token, user: userData } = res.data;
    localStorage.setItem('kalis_token', token);
    localStorage.setItem('kalis_user', JSON.stringify(userData));
    setUser(userData);
    return userData;
  };

  const register = async (name, email, phone, password) => {
    const res = await authAPI.register({ name, email, phone, password });
    const { token, user: userData } = res.data;
    localStorage.setItem('kalis_token', token);
    localStorage.setItem('kalis_user', JSON.stringify(userData));
    setUser(userData);
    return userData;
  };

  const logout = () => {
    localStorage.removeItem('kalis_token');
    localStorage.removeItem('kalis_user');
    localStorage.removeItem('kalis_shop');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
