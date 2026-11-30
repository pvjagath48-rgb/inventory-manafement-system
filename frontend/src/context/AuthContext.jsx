import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../services/inventoryApi';
import { clearAuthSession, getStoredToken, getStoredUser, setAuthSession } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()));

  const syncUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const profile = await authApi.me();
      setUser(profile);
      const rememberMe = Boolean(localStorage.getItem('ims_auth_token'));
      setAuthSession(token, profile, rememberMe);
    } catch {
      clearAuthSession();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    syncUser();
    const handleUnauthorized = () => {
      setUser(null);
    };
    window.addEventListener('ims:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('ims:unauthorized', handleUnauthorized);
  }, [syncUser]);

  const login = async (credentials, rememberMe = true) => {
    const data = await authApi.login(credentials);
    setAuthSession(data.token, data.user, rememberMe);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const data = await authApi.register(payload);
    setAuthSession(data.token, data.user, true);
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // Ignore network errors on stateless logout
    } finally {
      clearAuthSession();
      setUser(null);
    }
  };

  const isAdmin = Boolean(user?.roles?.includes('ADMIN'));

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user && getStoredToken()),
        isAdmin,
        login,
        register,
        logout,
        refreshProfile: syncUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
