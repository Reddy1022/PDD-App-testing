import { io } from 'socket.io-client';
import { getSocketUrl } from '../config/env';

export const createMobileSocket = (token) => {
  return io(getSocketUrl(), {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 8000,
    timeout: 20000,
  });
};
