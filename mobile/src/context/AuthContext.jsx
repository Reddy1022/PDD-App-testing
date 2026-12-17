import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api, { checkBackendHealth, classifyApiError, onUnauthorized, TOKEN_KEY, USER_KEY } from '../services/api';
import { loadBackendOrigin } from '../config/env';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [bootstrapping, setBootstrapping] = useState(true);
  const [backendStatus, setBackendStatus] = useState('checking'); // 'checking' | 'online' | 'offline'

  const verifyHealth = useCallback(async () => {
    try {
      setBackendStatus('checking');
      const data = await checkBackendHealth();
      setBackendStatus(data?.status === 'ok' ? 'online' : 'offline');
      return true;
    } catch {
      setBackendStatus('offline');
      return false;
    }
  }, []);

  const logout = useCallback(async () => {
    await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    return onUnauthorized(() => {
      logout();
    });
  }, [logout]);

  useEffect(() => {
    let active = true;
    (async () => {
      await loadBackendOrigin();
      verifyHealth();
      try {
        const storedToken = await AsyncStorage.getItem(TOKEN_KEY);
        const storedUserRaw = await AsyncStorage.getItem(USER_KEY);
        if (storedToken) {
          if (storedUserRaw && active) {
            try {
              setUser(JSON.parse(storedUserRaw));
            } catch {}
          }
          setToken(storedToken);
          const { data } = await api.get('/auth/me');
          if (active && data?.user) {
            setUser(data.user);
            await AsyncStorage.setItem(USER_KEY, JSON.stringify(data.user));
          }
        }
      } catch (err) {
        const parsed = classifyApiError(err);
        if (!parsed.isNetworkError && err?.response?.status === 401) {
          await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
          if (active) {
            setToken(null);
            setUser(null);
          }
        }
      } finally {
        if (active) setBootstrapping(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [verifyHealth]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email: email.trim(), password });
    await AsyncStorage.setItem(TOKEN_KEY, data.token);
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    setBackendStatus('online');
    return data.user;
  };

  const register = async ({ name, username, email, password }) => {
    const { data } = await api.post('/auth/register', {
      name: name.trim(),
      username: username?.trim() || undefined,
      email: email.trim(),
      password,
    });
    await AsyncStorage.setItem(TOKEN_KEY, data.token);
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    setBackendStatus('online');
    return data.user;
  };

  const refreshUser = useCallback(async () => {
    if (!token) return;
    try {
      const { data } = await api.get('/auth/me');
      if (data?.user) {
        setUser(data.user);
        await AsyncStorage.setItem(USER_KEY, JSON.stringify(data.user));
      }
    } catch {
      // ignore background refresh error
    }
  }, [token]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        bootstrapping,
        backendStatus,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        logout,
        setUser,
        refreshUser,
        verifyHealth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
