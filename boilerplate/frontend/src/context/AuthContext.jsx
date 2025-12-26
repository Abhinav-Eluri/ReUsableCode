import React, { createContext, useState, useEffect, useContext } from 'react';
import { login as loginApi, getCurrentUser } from '@/services/auth';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const accessToken = localStorage.getItem('accessToken');

    if (accessToken) {
      fetchUser();
    } else {
      setLoading(false);
    }
  }, []);

  const fetchUser = async () => {
    try {
      const userData = await getCurrentUser();
      setUser(userData);
    } catch (error) {
      logout();
    }
    setLoading(false);
  };

  const login = async (email, password) => {
    const data = await loginApi(email, password);

    // Check if 2FA is required
    if (data.requires_2fa) {
      return { requires_2fa: true, user_id: data.user_id };
    }

    // Normal login - store tokens and fetch user
    localStorage.setItem('accessToken', data.access);
    localStorage.setItem('refreshToken', data.refresh);
    await fetchUser();
    return { requires_2fa: false };
  };

  const logout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading, fetchUser }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
