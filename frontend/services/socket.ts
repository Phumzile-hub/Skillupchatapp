import { io, Socket } from 'socket.io-client';
import { getIdToken } from './firebase';
import { SERVER_URL } from './config';

let socket: Socket | null = null;

/** One shared connection. A fresh Firebase token is fetched on every (re)connect. */
export function getSocket(): Socket {
  if (!socket) {
    socket = io(SERVER_URL, {
      // Start with HTTP polling (works through the dev server and tunnels), then upgrade to WebSocket when possible.
      transports: ['polling', 'websocket'],
      auth: (cb) => {
        getIdToken().then((token) => cb({ token }), () => cb({}));
      },
    });
    socket.on('connect_error', (err) => {
      // Server refused (e.g. expired token): try again shortly with a new token.
      if (err.message === 'Unauthorized') setTimeout(() => socket?.connect(), 3000);
    });
  }
  if (!socket.connected) socket.connect();
  return socket;
}

export function disconnectSocket() {
  socket?.removeAllListeners();
  socket?.disconnect();
  socket = null;
}
