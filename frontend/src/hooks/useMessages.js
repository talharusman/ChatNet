import { useEffect, useState, useCallback } from 'react';
import { getSocket } from '../socketClient';
import { supabase } from '../supabaseClient';

/**
 * useMessages hook: manages direct message threads.
 * Each thread is a conversation with a specific peer user.
 * State: Map<peerUserId, messageArray>
 */
export function useMessages(currentUserId, socketReady) {
  const [conversations, setConversations] = useState(new Map());
  const [recentPeers, setRecentPeers] = useState([]);

  const getMessageKey = (message) =>
    message.id || message.clientMessageId || `${message.fromUserId}-${message.toUserId}-${message.type}-${message.timestamp || ''}`;

  const mergeMessages = (existingMessages, incomingMessages) => {
    const messageMap = new Map();

    [...existingMessages, ...incomingMessages].forEach((message) => {
      if (!message) return;
      messageMap.set(getMessageKey(message), message);
    });

    return Array.from(messageMap.values()).sort((left, right) => {
      const leftTimestamp = left.timestamp || 0;
      const rightTimestamp = right.timestamp || 0;
      return leftTimestamp - rightTimestamp;
    });
  };

  const normalizeMessageRow = (row) => ({
    id: row.id,
    clientMessageId: row.client_message_id || null,
    fromUserId: row.from_user_id,
    toUserId: row.to_user_id,
    text: row.text ?? undefined,
    imageUrl: row.image_url ?? undefined,
    audioUrl: row.audio_url ?? undefined,
    type: row.type,
    timestamp: row.sent_at || Date.parse(row.created_at) || Date.now(),
  });

  const upsertConversation = useCallback((peerId, messagesToMerge) => {
    if (!peerId) return;

    setConversations((prev) => {
      const next = new Map(prev);
      const existingMessages = next.get(peerId) || [];
      next.set(peerId, mergeMessages(existingMessages, messagesToMerge));
      return next;
    });
  }, []);

  // Listen for incoming messages
  useEffect(() => {
    const socket = getSocket();
    if (!socket) {
      return;
    }

    const handleDmMessage = (message) => {
      // message = { fromUserId, toUserId, text?, imageUrl?, audioUrl?, type, timestamp }
      console.log('Received DM:', message);

      const peerId = message.fromUserId === currentUserId ? message.toUserId : message.fromUserId;
      upsertConversation(peerId, [message]);
    };

    socket.on('dm:message', handleDmMessage);

    return () => {
      socket.off('dm:message', handleDmMessage);
    };
  }, [socketReady, currentUserId, upsertConversation]);

  const loadConversation = useCallback(
    async (peerId) => {
      if (!currentUserId || !peerId) {
        return [];
      }

      const [sentResult, receivedResult] = await Promise.all([
        supabase
          .from('messages')
          .select('*')
          .eq('from_user_id', currentUserId)
          .eq('to_user_id', peerId)
          .order('sent_at', { ascending: true }),
        supabase
          .from('messages')
          .select('*')
          .eq('from_user_id', peerId)
          .eq('to_user_id', currentUserId)
          .order('sent_at', { ascending: true }),
      ]);

      const sentMessages = sentResult.data || [];
      const receivedMessages = receivedResult.data || [];
      const mergedMessages = [...sentMessages, ...receivedMessages]
        .map(normalizeMessageRow)
        .sort((left, right) => (left.timestamp || 0) - (right.timestamp || 0));

      upsertConversation(peerId, mergedMessages);
      return mergedMessages;
    },
    [currentUserId]
  );

  const loadRecentPeers = useCallback(async () => {
    if (!currentUserId) {
      setRecentPeers([]);
      return [];
    }

    const [sentResult, receivedResult] = await Promise.all([
      supabase
        .from('messages')
        .select('to_user_id, sent_at')
        .eq('from_user_id', currentUserId)
        .order('sent_at', { ascending: false })
        .limit(100),
      supabase
        .from('messages')
        .select('from_user_id, sent_at')
        .eq('to_user_id', currentUserId)
        .order('sent_at', { ascending: false })
        .limit(100),
    ]);

    const peerMap = new Map();

    [...(sentResult.data || []), ...(receivedResult.data || [])].forEach((row) => {
      const peerId = row.to_user_id || row.from_user_id;
      if (!peerId || peerId === currentUserId || peerMap.has(peerId)) {
        return;
      }

      peerMap.set(peerId, {
        id: peerId,
        lastMessageAt: row.sent_at || 0,
      });
    });

    const peerIds = Array.from(peerMap.keys());
    if (peerIds.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, username, display_name')
        .in('id', peerIds);

      (profiles || []).forEach((profile) => {
        const existing = peerMap.get(profile.id);
        if (!existing) return;

        peerMap.set(profile.id, {
          ...existing,
          username: profile.username,
          display_name: profile.display_name,
          name: profile.display_name || profile.username,
        });
      });
    }

    const peers = Array.from(peerMap.values()).sort((left, right) => (right.lastMessageAt || 0) - (left.lastMessageAt || 0));
    setRecentPeers(peers);
    return peers;
  }, [currentUserId]);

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
        clientMessageId:
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      };

      socket.emit('dm:message', {
        toUserId,
        message,
      });

      return true;
    },
    [currentUserId, upsertConversation]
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
    loadConversation,
    loadRecentPeers,
    recentPeers,
  };
}
