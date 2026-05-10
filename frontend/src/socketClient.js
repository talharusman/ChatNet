import io from 'socket.io-client';

let socket = null;

/**
 * initSocket: initialize Socket.io connection with auth token.
 * Must be called after Supabase session is established.
 */
export function initSocket(token) {
  if (socket && socket.connected) {
    console.log('Socket already connected');
    return socket;
  }

  const serverUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:4000';

  socket = io(serverUrl, {
    auth: {
      token,
    },
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: 5,
  });

  socket.on('connect', () => {
    console.log('Socket connected:', socket.id);
  });

  socket.on('connect_error', (error) => {
    console.error('Socket connection error:', error);
  });

  socket.on('disconnect', (reason) => {
    console.log('Socket disconnected:', reason);
  });

  return socket;
}

/**
 * getSocket: return the current socket instance.
 */
export function getSocket() {
  return socket;
}

/**
 * disconnectSocket: close the socket connection.
 */
export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
