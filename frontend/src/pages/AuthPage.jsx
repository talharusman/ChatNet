import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';

/**
 * AuthPage: Login / Register form UI.
 * Switches between login and signup modes based on tab selection.
 */
export function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [infoMessage, setInfoMessage] = useState('');
  const [needsEmailConfirmation, setNeedsEmailConfirmation] = useState(false);

  const { signUp, signIn, resendConfirmationEmail, error: authError } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setInfoMessage('');
    setNeedsEmailConfirmation(false);

    if (isLogin) {
      const result = await signIn(email, password);
      if (!result.success) {
        console.error('Sign-in error:', result.error);
        if (result.needsEmailConfirmation) {
          setNeedsEmailConfirmation(true);
        }
      }
    } else {
      const result = await signUp(email, password, username, displayName);
      if (!result.success) {
        console.error('Sign-up error:', result.error);
      } else {
        setInfoMessage('Registration successful. If login fails, confirm your email from your inbox first.');
      }
    }

    setIsSubmitting(false);
  };

  const handleResendConfirmation = async () => {
    if (!email) {
      setInfoMessage('Enter your email first, then click resend.');
      return;
    }

    setIsSubmitting(true);
    const result = await resendConfirmationEmail(email);
    if (result.success) {
      setInfoMessage('Confirmation email sent. Please check inbox/spam, then login again.');
    }
    setIsSubmitting(false);
  };

  return (
    <div style={styles.container}>
      <div style={styles.bgOrbTop} />
      <div style={styles.bgOrbBottom} />
      <div style={styles.card}>
        <h1 style={styles.title}>ChatNet</h1>

        <div style={styles.tabs}>
          <button
            style={{
              ...styles.tab,
              ...(isLogin ? styles.tabActive : styles.tabInactive),
            }}
            onClick={() => setIsLogin(true)}
          >
            Login
          </button>
          <button
            style={{
              ...styles.tab,
              ...(!isLogin ? styles.tabActive : styles.tabInactive),
            }}
            onClick={() => setIsLogin(false)}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.field}>
            <label style={styles.label}>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={styles.input}
              placeholder="your@email.com"
            />
          </div>

          {!isLogin && (
            <>
              <div style={styles.field}>
                <label style={styles.label}>Username</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  style={styles.input}
                  placeholder="alice"
                />
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Display Name</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                  style={styles.input}
                  placeholder="Alice Smith"
                />
              </div>
            </>
          )}

          <div style={styles.field}>
            <label style={styles.label}>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={styles.input}
              placeholder="••••••••"
            />
          </div>

          {authError && <div style={styles.error}>{authError}</div>}

          {needsEmailConfirmation && (
            <div style={styles.helperBox}>
              <p style={styles.helperText}>Your email is not confirmed yet.</p>
              <button
                type="button"
                onClick={handleResendConfirmation}
                disabled={isSubmitting}
                style={{
                  ...styles.resendButton,
                  opacity: isSubmitting ? 0.6 : 1,
                  cursor: isSubmitting ? 'not-allowed' : 'pointer',
                }}
              >
                Resend confirmation email
              </button>
            </div>
          )}

          {infoMessage && <div style={styles.info}>{infoMessage}</div>}

          <button
            type="submit"
            disabled={isSubmitting}
            style={{
              ...styles.button,
              opacity: isSubmitting ? 0.6 : 1,
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
            }}
          >
            {isSubmitting ? 'Loading...' : isLogin ? 'Login' : 'Register'}
          </button>
        </form>

        <p style={styles.footer}>
          {isLogin
            ? "Don't have an account? Click Register above."
            : 'Already have an account? Click Login above.'}
        </p>
      </div>
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    background: 'radial-gradient(circle at 12% 15%, #d5f4ff 0%, #eef4ff 38%, #f7f8fc 100%)',
    fontFamily: 'Space Grotesk, system-ui, -apple-system, sans-serif',
    position: 'relative',
    overflow: 'hidden',
    padding: '1rem',
  },
  bgOrbTop: {
    position: 'absolute',
    width: '360px',
    height: '360px',
    borderRadius: '50%',
    top: '-120px',
    left: '-100px',
    background: 'radial-gradient(circle, rgba(18,173,255,0.24) 0%, rgba(18,173,255,0) 70%)',
    pointerEvents: 'none',
  },
  bgOrbBottom: {
    position: 'absolute',
    width: '420px',
    height: '420px',
    borderRadius: '50%',
    bottom: '-170px',
    right: '-120px',
    background: 'radial-gradient(circle, rgba(85,115,255,0.22) 0%, rgba(85,115,255,0) 68%)',
    pointerEvents: 'none',
  },
  card: {
    background: 'rgba(255,255,255,0.78)',
    backdropFilter: 'blur(10px)',
    padding: '2rem',
    borderRadius: '18px',
    boxShadow: '0 24px 45px rgba(20, 33, 71, 0.14)',
    border: '1px solid rgba(255,255,255,0.55)',
    width: '100%',
    maxWidth: '440px',
    zIndex: 1,
  },
  title: {
    fontSize: '2.4rem',
    fontWeight: '700',
    letterSpacing: '0.01em',
    marginBottom: '1.25rem',
    textAlign: 'center',
    color: '#121826',
  },
  tabs: {
    display: 'flex',
    gap: '1rem',
    marginBottom: '1.5rem',
    borderBottom: '1px solid #d7deea',
  },
  tab: {
    flex: 1,
    padding: '0.9rem',
    background: 'none',
    border: 'none',
    fontSize: '1.05rem',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.3s',
  },
  tabActive: {
    borderBottom: '3px solid #1a8bff',
    color: '#156fe5',
  },
  tabInactive: {
    color: '#8d98aa',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  label: {
    fontSize: '0.9rem',
    fontWeight: '700',
    color: '#344054',
    letterSpacing: '0.02em',
  },
  input: {
    padding: '0.88rem 0.95rem',
    border: '1px solid #cad4e6',
    borderRadius: '10px',
    fontSize: '1rem',
    fontFamily: 'inherit',
    background: 'rgba(255,255,255,0.95)',
    outline: 'none',
  },
  button: {
    padding: '0.92rem',
    background: 'linear-gradient(90deg, #0e80ff 0%, #0bc2f6 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '10px',
    fontSize: '1rem',
    fontWeight: '700',
    marginTop: '0.5rem',
    boxShadow: '0 10px 24px rgba(10, 134, 245, 0.26)',
  },
  error: {
    padding: '0.75rem',
    background: '#ffe6e6',
    border: '1px solid #ff4444',
    color: '#cc0000',
    borderRadius: '4px',
    fontSize: '0.9rem',
  },
  info: {
    padding: '0.75rem',
    background: '#edf6ff',
    border: '1px solid #4d9fff',
    color: '#0d3f7a',
    borderRadius: '4px',
    fontSize: '0.9rem',
  },
  helperBox: {
    background: '#fff8e7',
    border: '1px solid #ffd27a',
    borderRadius: '4px',
    padding: '0.75rem',
  },
  helperText: {
    margin: '0 0 0.5rem 0',
    color: '#7a5200',
    fontSize: '0.9rem',
  },
  resendButton: {
    width: '100%',
    padding: '0.6rem',
    border: '1px solid #c78a00',
    background: '#ffecbf',
    color: '#7a5200',
    borderRadius: '4px',
    fontSize: '0.9rem',
    fontWeight: '600',
  },
  footer: {
    textAlign: 'center',
    fontSize: '0.85rem',
    color: '#667085',
    marginTop: '1rem',
  },
};
