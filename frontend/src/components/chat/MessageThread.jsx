import React, { useEffect, useRef } from 'react';

/**
 * MessageThread: displays all messages in a conversation with a peer.
 */
export function MessageThread({ messages, peerUser, currentUserId }) {
  const messagesRef = useRef(null);

  // Auto-scroll to bottom whenever messages change (new message sent/received)
  useEffect(() => {
    const el = messagesRef.current;
    if (!el) return;
    // scroll to bottom so the newest message is visible after render
    try {
      window.requestAnimationFrame(() => {
        try {
          el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
        } catch (err) {
          el.scrollTop = el.scrollHeight;
        }
      });
    } catch (err) {
      // fallback
      el.scrollTop = el.scrollHeight;
    }
  }, [messages]);
  if (!peerUser) {
    return (
      <div style={styles.container}>
        <div style={styles.empty}>Select a user to start messaging</div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={styles.peerInfo}>
          <div style={styles.peerAvatar}>{peerUser.display_name?.[0] || peerUser.username?.[0] || '?'}</div>
          <div>
            <div style={styles.peerName}>{peerUser.display_name || peerUser.username}</div>
            <div style={styles.peerUsername}>@{peerUser.username}</div>
          </div>
        </div>
      </div>

      <div style={styles.messages} ref={messagesRef}>
        {messages.length === 0 ? (
          <div style={styles.empty}>No messages yet. Send one to start!</div>
        ) : (
          messages.map((msg, i) => (
            <MessageBubble
              key={`${msg.timestamp || i}-${msg.fromUserId || 'unknown'}-${i}`}
              message={msg}
              currentUserId={currentUserId}
            />
          ))
        )}
      </div>
    </div>
  );
}

/**
 * MessageBubble: renders a single message.
 */
function MessageBubble({ message, currentUserId }) {
  const isText = message.type === 'text';
  const isImage = message.type === 'image';
  const isAudio = message.type === 'audio';
  const isMine = Boolean(currentUserId && message.fromUserId === currentUserId);

  const timestamp = new Date(message.timestamp).toLocaleTimeString();

  return (
    <div
      style={{
        ...styles.bubbleRow,
        justifyContent: isMine ? 'flex-end' : 'flex-start',
      }}
    >
      <div
        style={{
          ...styles.bubble,
          ...(isMine ? styles.myBubble : styles.theirBubble),
        }}
      >
      {isText && <p style={styles.text}>{message.text}</p>}
      {isImage && (
        <img
          src={message.imageUrl}
          alt="Message"
          style={styles.image}
          onError={(e) => {
            e.target.style.display = 'none';
          }}
        />
      )}
      {isAudio && (
        <audio controls style={styles.audio}>
          <source src={message.audioUrl} type="audio/webm" />
          Your browser does not support audio playback.
        </audio>
      )}
      <div
        style={{
          ...styles.timestamp,
          ...(isMine ? styles.timestampMine : {}),
          textAlign: isMine ? 'right' : 'left',
        }}
      >
        {timestamp}
      </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    flex: 1,
    minHeight: 0,
    background: 'linear-gradient(135deg, #f5f7fa 0%, #eef2f7 100%)',
  },
  header: {
    borderBottom: '1px solid #e0e6ed',
    padding: '1rem 1.5rem',
    background: 'linear-gradient(135deg, #ffffff 0%, #f8fafb 100%)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
  },
  peerInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
  },
  peerAvatar: {
    width: '48px',
    height: '48px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #0084ff 0%, #0063d8 100%)',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 'bold',
    fontSize: '1.2rem',
    boxShadow: '0 4px 12px rgba(0, 132, 255, 0.25)',
  },
  peerName: {
    fontSize: '1.05rem',
    fontWeight: '700',
    color: '#0a0e27',
  },
  peerUsername: {
    fontSize: '0.8rem',
    color: '#8899aa',
  },
  messages: {
    flex: 1,
    minHeight: 0,
    overflowY: 'auto',
    padding: '1.2rem 1.5rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
    backgroundImage: 'url("data:image/svg+xml,%3Csvg width="60" height="60" viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg"%3E%3Cg fill="none" fill-rule="evenodd"%3E%3Cg fill="%23f0f4f8" fill-opacity="0.05"%3E%3Cpath d="M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z"/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")',
  },
  bubbleRow: {
    display: 'flex',
    width: '100%',
  },
  bubble: {
    maxWidth: '68%',
    padding: '0.75rem 1rem',
    borderRadius: '18px',
    wordWrap: 'break-word',
    boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
    transition: 'transform 0.1s ease, box-shadow 0.1s ease',
  },
  myBubble: {
    background: 'linear-gradient(90deg, #4aadffdb  0%, #4aadffdb 100%)',
    borderBottomRightRadius: '4px',
    color: 'white',
  },
  theirBubble: {
    background: '#ffffff',
    borderBottomLeftRadius: '4px',
  },
  text: {
    margin: 0,
    fontSize: '0.95rem',
    color: '#111b21',
    lineHeight: 1.4,
  },
  image: {
    maxWidth: '100%',
    borderRadius: '12px',
    marginTop: '0.3rem',
  },
  audio: {
    width: '100%',
    marginTop: '0.3rem',
  },
  timestamp: {
    fontSize: '0.7rem',
    color: '#999',
    marginTop: '0.4rem',
    opacity: 0.8,
  },
  timestampMine: {
    color: 'rgba(255, 255, 255, 0.8)',
  },
  empty: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    color: '#8899aa',
    fontSize: '1rem',
  },
};
