import { io } from 'socket.io-client';
import { getSocketUrl } from './serverConfig';

export const createSocketConnection = (token) => {
  return io(getSocketUrl(), {
    auth: { token },
    extraHeaders: {
      'bypass-tunnel-reminder': 'true',
    },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  });
};
