import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('nexgile_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [language, setLanguage] = useState(localStorage.getItem('nexgile_lang') || 'en');
  const [currency, setCurrency] = useState(localStorage.getItem('nexgile_curr') || 'USD');
  const [timezone, setTimezone] = useState(localStorage.getItem('nexgile_tz') || 'UTC');
  const [toast, setToast] = useState(null);
  const [cart, setCart] = useState([]);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('nexgile_token', res.data.access_token);
    localStorage.setItem('nexgile_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    showToast(`Welcome back, ${res.data.user.full_name} (${res.data.user.role_name})`);
    return res.data.user;
  };

  const roleLogin = async (roleSlug) => {
    const res = await api.post('/auth/role-login', { role_slug: roleSlug });
    localStorage.setItem('nexgile_token', res.data.access_token);
    localStorage.setItem('nexgile_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    showToast(`Signed in as ${res.data.user.role_name}`);
    return res.data.user;
  };

  const logout = () => {
    localStorage.removeItem('nexgile_token');
    localStorage.removeItem('nexgile_user');
    setUser(null);
  };

  const updatePrefs = (key, val) => {
    if (key === 'language') {
      setLanguage(val);
      localStorage.setItem('nexgile_lang', val);
    } else if (key === 'currency') {
      setCurrency(val);
      localStorage.setItem('nexgile_curr', val);
    } else if (key === 'timezone') {
      setTimezone(val);
      localStorage.setItem('nexgile_tz', val);
    }
  };

  const addToCart = (pkg) => {
    setCart((prev) => {
      if (prev.some((i) => i.id === pkg.id)) return prev;
      return [...prev, { ...pkg, travelers: 1 }];
    });
    showToast(`Added "${pkg.title}" to booking cart`);
  };

  const removeFromCart = (id) => setCart((prev) => prev.filter((i) => i.id !== id));
  const clearCart = () => setCart([]);

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        roleLogin,
        logout,
        language,
        currency,
        timezone,
        updatePrefs,
        toast,
        showToast,
        setToast,
        cart,
        addToCart,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
