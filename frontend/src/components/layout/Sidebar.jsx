import React from 'react';

/**
 * Sidebar: displays list of chats and online contacts.
 * User click should open DM thread with that user.
 */
export function Sidebar({ users, selectedUserId, onSelectUser, isLoading, title = 'Chats' }) {
  if (isLoading) {
    return <div style={styles.sidebar}>Loading users...</div>;
  }

  return (
    <div style={styles.sidebar}>
      <h3 style={styles.title}>{title} ({users.length})</h3>
      <div style={styles.userList}>
        {users.length === 0 ? (
          <p style={styles.empty}>No conversations yet</p>
        ) : (
          users.map((user) => (
            <div
              key={user.id}
              style={{
                ...styles.userItem,
                ...(selectedUserId === user.id ? styles.userItemActive : {}),
              }}
              onClick={() => onSelectUser(user.id)}
            >
              <div style={styles.userAvatar}>{user.display_name?.[0] || user.username?.[0] || '?'}</div>
              <div style={styles.userInfo}>
                <div style={styles.userName}>{user.display_name || user.username}</div>
                <div style={styles.userUsername}>@{user.username}</div>
              </div>
              <div
                style={{
                  ...styles.onlineDot,
                  background: user.isOnline
                    ? 'linear-gradient(135deg, #00d4aa 0%, #00b894 100%)'
                    : '#d1d7de',
                  boxShadow: user.isOnline ? '0 0 0 3px rgba(0, 212, 170, 0.2)' : 'none',
                  animation: user.isOnline ? 'pulse 2s ease-in-out infinite' : 'none',
                }}
              />
            </div>
          ))
        )}
      </div>
    </div>
  );
}

const styles = {
  sidebar: {
    width: '300px',
    border: 'none',
    padding: '1rem',
    background: '#ffffff',
    overflowY: 'auto',
    maxHeight: 'calc(100vh - 110px)',
    borderRadius: '12px',
    boxShadow: '0 8px 24px rgba(0,0,0,0.1)',
  },
  title: {
    margin: '0 0 1.2rem 0',
    fontSize: '1.15rem',
    fontWeight: '800',
    color: '#0a0e27',
    letterSpacing: '-0.3px',
  },
  userList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.6rem',
  },
  userItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.9rem',
    padding: '0.9rem 1rem',
    borderRadius: '12px',
    cursor: 'pointer',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    border: '2px solid transparent',
    background: '#f8fafb',
  },
  userItemActive: {
    background: 'linear-gradient(135deg, #e8f2ff 0%, #f0f8ff 100%)',
    border: '2px solid #0084ff',
    boxShadow: '0 4px 12px rgba(0, 132, 255, 0.15)',
  },
  userAvatar: {
    width: '44px',
    height: '44px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #0084ff 0%, #0063d8 100%)',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 'bold',
    fontSize: '1.1rem',
    flexShrink: 0,
    boxShadow: '0 4px 12px rgba(0, 132, 255, 0.25)',
  },
  userInfo: {
    flex: 1,
    minWidth: 0,
  },
  userName: {
    fontSize: '0.95rem',
    fontWeight: '700',
    color: '#0a0e27',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  userUsername: {
    fontSize: '0.8rem',
    color: '#8899aa',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  onlineDot: {
    width: '12px',
    height: '12px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #00d4aa 0%, #00b894 100%)',
    flexShrink: 0,
    boxShadow: '0 0 0 3px rgba(0, 212, 170, 0.2)',
    animation: 'pulse 2s ease-in-out infinite',
  },
  empty: {
    textAlign: 'center',
    color: '#8899aa',
    fontSize: '0.9rem',
    paddingTop: '1rem',
  },
};
