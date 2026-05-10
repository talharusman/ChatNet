import { useEffect, useState, useCallback } from 'react';
import { getSocket } from '../socketClient';

/**
 * useMessages hook: manages direct message threads.
 * Each thread is a conversation with a specific peer user.
 * State: Map<peerUserId, messageArray>
 */
export function useMessages(currentUserId, socketReady) {
  const [conversations, setConversations] = useState(new Map());

  // Listen for incoming messages
  useEffect(() => {
    const socket = getSocket();
    if (!socket) {
      return;
    }

    const handleDmMessage = (message) => {
      // message = { fromUserId, toUserId, text?, imageUrl?, audioUrl?, type, timestamp }
      console.log('Received DM:', message);

      // Determine peer: if we're the recipient, peer is sender; if we're sender, peer is recipient
      // For state management, we'll key by the OTHER user
      const peerId = message.fromUserId; // We assume receiving messages use fromUserId as peer
      // (This is simplified; in full app, might track both directions)

      setConversations((prev) => {
        const newConvs = new Map(prev);
        const thread = newConvs.get(peerId) || [];
        newConvs.set(peerId, [...thread, message]);
        return newConvs;
      });
    };

    socket.on('dm:message', handleDmMessage);

    return () => {
      socket.off('dm:message', handleDmMessage);
    };
  }, [socketReady]);

  // Function to send a message
  const sendMessage = useCallback(
    (toUserId, text, type = 'text', imageUrl = null, audioUrl = null) => {
      const socket = getSocket();
      if (!socket || !socket.connected) {
        console.error('Socket not connected');
        return false;
      }

      if (!currentUserId) {
        console.error('Missing current user ID');
        return false;
      }

      const message = {
        fromUserId: currentUserId,
        toUserId,
        text: type === 'text' ? text : undefined,
        imageUrl: type === 'image' ? imageUrl : undefined,
        audioUrl: type === 'audio' ? audioUrl : undefined,
        type,
        timestamp: Date.now(),
      };

      socket.emit('dm:message', {
        toUserId,
        message,
      });

      // Add to local state
      setConversations((prev) => {
        const newConvs = new Map(prev);
        const thread = newConvs.get(toUserId) || [];
        newConvs.set(toUserId, [...thread, message]);
        return newConvs;
      });

      return true;
    },
    [currentUserId]
  );

  // Function to get messages for a specific conversation
  const getConversation = useCallback(
    (peerId) => {
      return conversations.get(peerId) || [];
    },
    [conversations]
  );

  return {
    conversations,
    sendMessage,
    getConversation,
  };
}
