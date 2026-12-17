import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { createMobileSocket } from '../services/socket';
import api from '../services/api';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { token, isAuthenticated } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [latestToast, setLatestToast] = useState(null);
  const [reconnectTick, setReconnectTick] = useState(0);

  const showBanner = useCallback((text, type = 'info') => {
    setLatestToast({ id: Date.now(), text, type });
    setTimeout(() => {
      setLatestToast((cur) => (cur && Date.now() - cur.id >= 2800 ? null : cur));
    }, 3200);
  }, []);

  const refreshUnread = useCallback(async () => {
    if (!isAuthenticated) {
      setUnreadCount(0);
      return;
    }
    try {
      const { data } = await api.get('/notifications');
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // ignore transient poll failures
    }
  }, [isAuthenticated]);

  const reconnectSocket = useCallback(() => {
    setReconnectTick((k) => k + 1);
  }, []);

  useEffect(() => {
    refreshUnread();
  }, [refreshUnread]);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      setConnected(false);
      return undefined;
    }

    const s = createMobileSocket(token);
    s.on('connect', () => setConnected(true));
    s.on('disconnect', () => setConnected(false));
    s.on('connect_error', () => setConnected(false));
    s.on('notification:new', (notif) => {
      setUnreadCount((c) => c + 1);
      showBanner(notif?.title || 'New notification received', 'info');
    });

    setSocket(s);

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && !s.connected) {
        s.connect();
      }
    });

    return () => {
      sub.remove();
      s.disconnect();
    };
  }, [isAuthenticated, token, reconnectTick, showBanner]);

  return (
    <SocketContext.Provider
      value={{
        socket,
        connected,
        unreadCount,
        setUnreadCount,
        refreshUnread,
        latestToast,
        showBanner,
        reconnectSocket,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used inside SocketProvider');
  return ctx;
};
