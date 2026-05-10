import React from 'react';
import { useAuth } from './hooks/useAuth';
import { AuthPage } from './pages/AuthPage';
import { ChatPage } from './pages/ChatPage';

/**
 * Main App component: Routes based on authentication state.
 */
function App() {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <p>Initializing session...</p>
      </div>
    );
  }

  return session ? <ChatPage /> : <AuthPage />;
}

const styles = {
  loadingContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    fontSize: '1rem',
    color: '#666',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    backgroundColor: '#f5f5f5',
  },
};

export default App;
