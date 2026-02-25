import React, { createContext, useContext, useState, useEffect } from 'react';
import { shopAPI } from '../services/api';
import { useAuth } from './AuthContext';

const ShopContext = createContext(null);

export function ShopProvider({ children }) {
  const { user } = useAuth();
  const [shops, setShops] = useState([]);
  const [currentShop, setCurrentShop] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && user.role === 'vendor') {
      loadShops();
    } else {
      setLoading(false);
    }
  }, [user]);

  const loadShops = async () => {
    try {
      const res = await shopAPI.getAll();
      setShops(res.data.shops);
      const savedShopId = localStorage.getItem('kalis_shop');
      const found = res.data.shops.find((s) => s.id === parseInt(savedShopId, 10));
      if (found) {
        setCurrentShop(found);
      } else if (res.data.shops.length > 0) {
        setCurrentShop(res.data.shops[0]);
        localStorage.setItem('kalis_shop', res.data.shops[0].id);
      }
    } catch (err) {
      console.error('Load shops error:', err);
    } finally {
      setLoading(false);
    }
  };

  const selectShop = (shop) => {
    setCurrentShop(shop);
    localStorage.setItem('kalis_shop', shop.id);
  };

  return (
    <ShopContext.Provider value={{ shops, currentShop, loading, selectShop, loadShops }}>
      {children}
    </ShopContext.Provider>
  );
}

export function useShop() {
  const context = useContext(ShopContext);
  if (!context) throw new Error('useShop must be used within ShopProvider');
  return context;
}
