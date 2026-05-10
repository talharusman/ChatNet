import { useEffect, useState } from 'react';
import { getSocket } from '../socketClient';

/**
 * usePresence hook: manages online user list.
 * Listens for presence:initial and presence:update events.
 */
export function usePresence(socketReady) {
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) {
      setLoading(false);
      return;
    }

    // Listen for initial presence list
    const handlePresenceInitial = (users) => {
      console.log('Received presence:initial:', users);
      setOnlineUsers(users || []);
      setLoading(false);
    };

    // Listen for presence updates (join/leave)
    const handlePresenceUpdate = ({ type, user }) => {
      console.log(`Presence update - ${type}:`, user);

      setOnlineUsers((prev) => {
        if (type === 'join') {
          // Add user if not already present
          const exists = prev.some((u) => u.id === user.id);
          return exists ? prev : [...prev, user];
        } else if (type === 'leave') {
          // Remove user
          return prev.filter((u) => u.id !== user.id);
        }
        return prev;
      });
    };

    socket.on('presence:initial', handlePresenceInitial);
    socket.on('presence:update', handlePresenceUpdate);

    if (socket.connected) {
      setLoading(false);
    }

    const handleConnect = () => {
      setLoading(false);
    };

    socket.on('connect', handleConnect);

    return () => {
      socket.off('presence:initial', handlePresenceInitial);
      socket.off('presence:update', handlePresenceUpdate);
      socket.off('connect', handleConnect);
    };
  }, [socketReady]);

  return { onlineUsers, loading };
}
