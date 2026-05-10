import React, { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { usePresence } from '../hooks/usePresence';
import { useMessages } from '../hooks/useMessages';
import { useWebRTC } from '../hooks/useWebRTC';
import { initSocket, disconnectSocket } from '../socketClient';
import { supabase } from '../supabaseClient';
import { Sidebar } from '../components/layout/Sidebar';
import { MessageThread } from '../components/chat/MessageThread';
import { MessageInput } from '../components/chat/MessageInput';
import { CallDialog, CallingStatus, ActiveCall } from '../components/call/CallDialog';

/**
 * ChatPage: main chat interface with sidebar, messages, and call controls.
 */
export function ChatPage() {
  const { user, session, getProfile, signOut } = useAuth();
  const [socketReady, setSocketReady] = useState(0);
  const { onlineUsers, loading: presenceLoading } = usePresence(socketReady);
  const {
    conversations,
    sendMessage,
    getConversation,
    loadConversation,
    loadRecentPeers,
    recentPeers,
  } = useMessages(user?.id, socketReady);
  const { callState, remoteUser, startCall, acceptCall, rejectCall, endCall, remoteAudioRef, toggleMute, isMuted } =
    useWebRTC(user?.id, socketReady);

  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const [error, setError] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [imageUploadError, setImageUploadError] = useState(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [contacts, setContacts] = useState([]);

  // Initialize socket on mount
  useEffect(() => {
    if (!session || !user) {
      return;
    }

    const initializeSocket = async () => {
      try {
        setError(null);
        setConnectionStatus('connecting');

        // Get user's profile from Supabase
        let profile = await getProfile(user.id);
        
        // If profile doesn't exist, create it (backup for registration failures)
        if (!profile) {
          console.log('Profile not found, creating backup profile for user:', user.id);
          const { error: createError } = await supabase
            .from('profiles')
            .insert({
              id: user.id,
              username: user.email?.split('@')[0] || 'user',
              display_name: user.email,
            });
          
          if (createError) {
            console.warn('Failed to create backup profile:', createError);
          } else {
            // Fetch the newly created profile
            profile = await getProfile(user.id);
          }
        }
        
        setUserProfile(profile || { display_name: user.email });

        // Initialize socket with JWT token
        const socket = initSocket(session.access_token);

        const emitJoin = () => {
          console.log('Socket connected, emitting user:join');

          socket.emit('user:join', {
            id: user.id,
            username: profile?.username || user.email.split('@')[0],
            display_name: profile?.display_name || user.email,
            name: profile?.display_name || user.email,
          });

          setConnectionStatus('connected');
          setSocketReady((prev) => prev + 1);
        };

        // Wait for socket connection
        if (socket.connected) {
          emitJoin();
        } else {
          socket.once('connect', emitJoin);
        }

        socket.on('connect_error', (err) => {
          console.error('Socket error:', err);
          setError(err.message);
          setConnectionStatus('error');
        });

        socket.on('error', (err) => {
          console.error('Socket error event:', err);
          setError(err);
          setConnectionStatus('error');
        });
      } catch (err) {
        console.error('Failed to initialize socket:', err);
        setError(err.message);
        setConnectionStatus('error');
      }
    };

    initializeSocket();

    return () => {
      disconnectSocket();
    };
  }, [user, session]);

  // Load recent peers from stored messages and merge them with online users
  useEffect(() => {
    const mergeContacts = () => {
      const contactMap = new Map();

      recentPeers.forEach((peer) => {
        if (!peer?.id || peer.id === user?.id) return;
        contactMap.set(peer.id, {
          ...peer,
          isOnline: false,
        });
      });

      onlineUsers.forEach((onlineUser) => {
        if (!onlineUser?.id || onlineUser.id === user?.id) return;

        const existing = contactMap.get(onlineUser.id) || {};
        contactMap.set(onlineUser.id, {
          ...existing,
          ...onlineUser,
          isOnline: true,
        });
      });

      const mergedContacts = Array.from(contactMap.values()).sort((left, right) => {
        const leftTime = left.lastMessageAt || 0;
        const rightTime = right.lastMessageAt || 0;
        return rightTime - leftTime;
      });

      setContacts(mergedContacts);
    };

    mergeContacts();
  }, [onlineUsers, recentPeers, user?.id]);

  useEffect(() => {
    if (!user?.id) {
      return;
    }

    loadRecentPeers().catch((err) => {
      console.error('Failed to load recent peers:', err);
    });
  }, [user?.id, loadRecentPeers]);

  useEffect(() => {
    if (!selectedUserId && contacts.length > 0) {
      setSelectedUserId(contacts[0].id);
    }
  }, [contacts, selectedUserId]);

  useEffect(() => {
    if (!selectedUserId) {
      return;
    }

    loadConversation(selectedUserId).catch((err) => {
      console.error('Failed to load conversation history:', err);
    });
  }, [selectedUserId, loadConversation]);

  const handleLogout = async () => {
    await signOut();
    disconnectSocket();
  };

  const handleSelectUser = (userId) => {
    setSelectedUserId(userId);
  };

  const handleSendMessage = (text) => {
    if (selectedUserId) {
      sendMessage(selectedUserId, text, 'text');
    }
  };

  const handleSendImage = async (file) => {
    if (!selectedUserId || !user?.id) {
      return;
    }

    try {
      setImageUploadError(null);
      setIsUploadingImage(true);

      const fileExtension = (file.name.split('.').pop() || 'jpg').replace(/[^a-zA-Z0-9]/g, '');
      const objectPath = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExtension}`;

      const { data } = await supabase.auth.getSession();
      const accessToken = data?.session?.access_token || session?.access_token;

      if (!accessToken) {
        throw new Error('Missing auth session for image upload. Please login again.');
      }

      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

      const uploadResponse = await fetch(
        `${supabaseUrl}/storage/v1/object/chat-images/${objectPath}`,
        {
          method: 'POST',
          headers: {
            apikey: anonKey,
            Authorization: `Bearer ${accessToken}`,
            'x-upsert': 'false',
            'Content-Type': file.type || 'application/octet-stream',
          },
          body: file,
        }
      );

      if (!uploadResponse.ok) {
        const uploadErrorText = await uploadResponse.text();
        throw new Error(uploadErrorText || 'Image upload failed');
      }

      const imageUrl = `${supabaseUrl}/storage/v1/object/public/chat-images/${objectPath}`;
      sendMessage(selectedUserId, '', 'image', imageUrl);
    } catch (err) {
      console.error('Image upload failed:', err);
      setImageUploadError(err?.message || 'Image upload failed. Check your Storage bucket/policies.');
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleStartCall = () => {
    if (selectedUserId) {
      startCall(selectedUserId);
    }
  };

  const selectedUser = contacts.find((u) => u.id === selectedUserId) || onlineUsers.find((u) => u.id === selectedUserId);
  const messages = selectedUserId ? getConversation(selectedUserId) : [];

  if (connectionStatus === 'connecting') {
    return (
      <div style={styles.wrapper}>
        <p>Connecting to chat server...</p>
      </div>
    );
  }

  if (connectionStatus === 'error') {
    return (
      <div style={styles.wrapper}>
        <h2>Connection Error</h2>
        <p>{error}</p>
        <p>Please refresh the page or try again later.</p>
      </div>
    );
  }

  return (
    <div style={styles.wrapper}>
      <header style={styles.header}>
        <h1 style={styles.title}>ChatNet</h1>
        <div style={styles.headerRight}>
          <span style={styles.userInfo}>Welcome, {userProfile?.display_name || user?.email}</span>
          <button style={styles.logoutButton} onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      <div style={styles.main}>
        <Sidebar
          users={contacts}
          selectedUserId={selectedUserId}
          onSelectUser={handleSelectUser}
          isLoading={presenceLoading}
          title="Recent Chats"
        />

        <div style={styles.chatArea}>
          <MessageThread messages={messages} peerUser={selectedUser} currentUserId={user?.id} />
          {selectedUser && (
            <div style={styles.inputWrapper}>
              <button style={styles.callButton} onClick={handleStartCall} disabled={callState !== 'idle'}>
                📞 Call
              </button>
              <MessageInput
                onSendMessage={handleSendMessage}
                onSendImage={handleSendImage}
                disabled={!selectedUser}
                isUploadingImage={isUploadingImage}
              />
            </div>
          )}
          {imageUploadError && <div style={styles.uploadError}>{imageUploadError}</div>}
        </div>
      </div>

      {/* Call dialogs */}
      {callState === 'incoming' && remoteUser && (
        <CallDialog caller={remoteUser} onAccept={acceptCall} onReject={rejectCall} />
      )}

      {callState === 'calling' && remoteUser && (
        <CallingStatus remotePeer={remoteUser} onCancel={endCall} />
      )}

      {callState === 'in-call' && remoteUser && (
        <ActiveCall remotePeer={remoteUser} onEndCall={endCall} remoteAudioRef={remoteAudioRef} onToggleMute={toggleMute} isMuted={isMuted} />
      )}
    </div>
  );
}

const styles = {
  wrapper: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    fontFamily: '"Inter", "Segoe UI", "Helvetica Neue", Helvetica, Arial, sans-serif',
    background: 'linear-gradient(180deg, #f6fbff 0%, #f0f6ff 60%)',
  },
  header: {
    background: 'linear-gradient(90deg, var(--primary-1), var(--primary-2))',
    borderBottom: 'none',
    padding: '1.2rem 2.5rem',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    boxShadow: '0 8px 40px rgba(3,102,255,0.18)',
  },
  title: {
    margin: 0,
    fontSize: '2.4rem',
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: '-0.6px',
    textShadow: '0 2px 8px rgba(0,0,0,0.12)',
  },
  headerRight: {
    display: 'flex',
    gap: '1rem',
    alignItems: 'center',
  },
  userInfo: {
    fontSize: '0.95rem',
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '500',
  },
  logoutButton: {
    padding: '0.65rem 1.5rem',
    background: 'linear-gradient(135deg, #ff4757 0%, #ee5a6f 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '20px',
    cursor: 'pointer',
    fontSize: '0.95rem',
    fontWeight: '700',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    boxShadow: '0 6px 20px rgba(255, 71, 87, 0.3)',
  },
  main: {
    display: 'flex',
    flex: 1,
    minHeight: 0,
    gap: '1rem',
    padding: '1rem',
    background: 'transparent',
  },
  chatArea: {
    flex: 1,
    minHeight: 0,
    display: 'flex',
    flexDirection: 'column',
    background: 'linear-gradient(180deg, var(--glass-2), rgba(255,255,255,0.98))',
    border: '1px solid rgba(220,228,236,0.7)',
    borderRadius: '16px',
    overflow: 'hidden',
    boxShadow: '0 20px 60px rgba(12,32,64,0.06)',
  },
  inputWrapper: {
    display: 'flex',
    gap: '0.9rem',
    padding: '1.25rem',
    borderTop: '1px solid rgba(224,230,237,0.7)',
    background: 'linear-gradient(180deg, rgba(255,255,255,0.95), rgba(248,250,253,0.96))',
    alignItems: 'center',
  },
  callButton: {
    padding: '0.85rem 1.4rem',
    background: 'linear-gradient(135deg, #00d4aa 0%, #00b894 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '20px',
    cursor: 'pointer',
    fontSize: '1rem',
    fontWeight: '700',
    whiteSpace: 'nowrap',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    boxShadow: '0 6px 20px rgba(0, 180, 148, 0.3)',
  },
  uploadError: {
    margin: '0 1rem 1rem 1rem',
    padding: '1rem',
    borderRadius: '8px',
    background: '#ffe8e8',
    border: '1px solid #ffb4b4',
    color: '#a40000',
    fontSize: '0.85rem',
    fontWeight: '500',
  },
};
