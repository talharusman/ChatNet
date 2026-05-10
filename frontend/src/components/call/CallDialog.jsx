import React, { useState, useEffect, useRef } from 'react';

/**
 * CallDialog: popup for incoming call.
 * Shows caller info and accept/reject buttons.
 */
export function CallDialog({ caller, onAccept, onReject }) {
  const [ringCount, setRingCount] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setRingCount((c) => (c + 1) % 4);
    }, 600);
    return () => clearInterval(interval);
  }, []);

  if (!caller) {
    return null;
  }

  return (
    <div style={styles.overlay}>
      <div style={styles.dialog}>
        <div style={styles.avatar}>{caller.display_name?.[0] || caller.username?.[0] || '?'}</div>
        <h2 style={styles.title}>Incoming Call</h2>
        <p style={styles.callerInfo}>
          {caller.display_name || caller.username}
        </p>
        <p style={styles.ringing}>
          {'📱'.repeat(ringCount) || '📞'}
        </p>
        <div style={styles.actions}>
          <button style={{ ...styles.button, ...styles.rejectButton }} onClick={onReject}>
            ✕ Reject
          </button>
          <button style={{ ...styles.button, ...styles.acceptButton }} onClick={onAccept}>
            ✓ Accept
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * CallingStatus: shows when initiating outgoing call (ringing)
 */
export function CallingStatus({ remotePeer, onCancel }) {
  const [ringCount, setRingCount] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setRingCount((c) => (c + 1) % 4);
    }, 500);
    return () => clearInterval(interval);
  }, []);

  return (
    <div style={styles.overlay}>
      <div style={styles.dialog}>
        <div style={styles.avatar}>{remotePeer.display_name?.[0] || remotePeer.username?.[0] || '?'}</div>
        <h2 style={styles.title}>Calling</h2>
        <p style={styles.callerInfo}>
          {remotePeer.display_name || remotePeer.username}
        </p>
        <p style={styles.ringing}>
          {'⏱'.repeat(ringCount) || '📞'}
        </p>
        <button style={{ ...styles.button, ...styles.cancelButton }} onClick={onCancel}>
          ✕ Cancel
        </button>
      </div>
    </div>
  );
}

/**
 * ActiveCall: overlay for ongoing call with timer and controls.
 */
export function ActiveCall({ remotePeer, onEndCall, remoteAudioRef, onToggleMute, isMuted }) {
  const [callDuration, setCallDuration] = useState(0);
  const [isSpeaker, setIsSpeaker] = useState(true);
  const callStartTimeRef = useRef(Date.now());

  useEffect(() => {
    const updateTimer = () => {
      const elapsed = Math.floor((Date.now() - callStartTimeRef.current) / 1000);
      setCallDuration(elapsed);
    };

    const interval = setInterval(updateTimer, 1000);
    updateTimer(); // Update immediately
    return () => clearInterval(interval);
  }, []);

  // Ensure audio continues playing when tab regains focus
  useEffect(() => {
    const handleFocus = () => {
      if (remoteAudioRef.current) {
        console.log('Window focused, resuming audio');
        remoteAudioRef.current.play?.().catch((err) => {
          console.warn('Failed to resume audio on focus:', err.message);
        });
      }
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [remoteAudioRef]);

  const formatTime = (seconds) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.callDialog}>
        <div style={styles.callHeader}>
          <div style={styles.callAvatar}>{remotePeer.display_name?.[0] || remotePeer.username?.[0] || '?'}</div>
          <div style={styles.callDetails}>
            <h3 style={styles.callPeerName}>{remotePeer.display_name || remotePeer.username}</h3>
            <p style={styles.callDuration}><span style={styles.durationPill}>{formatTime(callDuration)}</span></p>
            <p style={styles.callStatus}>Call in progress</p>
          </div>
        </div>

        <audio 
          autoPlay 
          playsInline 
          controls
          ref={remoteAudioRef} 
          style={{ display: 'none' }} 
          onError={(e) => console.error('Audio element error:', e.target.error)}
          onLoadedMetadata={() => console.log('Remote audio loaded')}
        />

        <div style={styles.callControls}>
          <button
            style={{
              ...styles.controlButton,
              ...(isMuted ? styles.controlButtonActive : {}),
            }}
            onClick={() => onToggleMute?.()}
            title={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted ? '🔇' : '🎤'}
          </button>
          <button
            style={{
              ...styles.controlButton,
              ...(isSpeaker ? styles.controlButtonActive : {}),
            }}
            onClick={() => setIsSpeaker(!isSpeaker)}
            title={isSpeaker ? 'Earpiece' : 'Speaker'}
          >
            {isSpeaker ? '🔊' : '📱'}
          </button>
        </div>

        <button style={styles.hangupButton} onClick={onEndCall}>
          📞 End Call
        </button>
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(10, 20, 35, 0.7)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  dialog: {
    background: 'linear-gradient(135deg, #ffffff 0%, #f8fafb 100%)',
    backdropFilter: 'blur(12px)',
    padding: '2.5rem 2rem',
    borderRadius: '24px',
    textAlign: 'center',
    boxShadow: '0 30px 60px rgba(11, 26, 50, 0.3)',
    maxWidth: '420px',
    border: '1px solid rgba(255,255,255,0.8)',
  },
  avatar: {
    width: '110px',
    height: '110px',
    borderRadius: '50%',
    background: 'radial-gradient(circle at 35% 25%, #46b8ff 0%, #0084ff 40%, #0063d8 100%)',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '2.6rem',
    fontWeight: '900',
    margin: '0 auto 1.8rem',
    boxShadow: '0 12px 34px rgba(3, 102, 255, 0.24), 0 0 0 6px rgba(0,136,255,0.06)',
    transform: 'translateZ(0)',
    animation: 'ring 1.8s infinite ease-in-out',
  },
  title: {
    margin: '0 0 0.5rem 0',
    fontSize: '1.8rem',
    color: '#0a0e27',
    fontWeight: '800',
  },
  callerInfo: {
    margin: '0 0 0.8rem 0',
    fontSize: '1.1rem',
    color: '#3f4a5e',
    fontWeight: '500',
  },
  ringing: {
    margin: '1rem 0 1.5rem 0',
    fontSize: '1.4rem',
    height: '1.6rem',
    animation: 'pulse 1s infinite',
    color: '#0077ff',
  },
  actions: {
    display: 'flex',
    gap: '1.2rem',
    justifyContent: 'center',
  },
  button: {
    padding: '0.95rem 1.8rem',
    border: 'none',
    borderRadius: '14px',
    fontSize: '1rem',
    fontWeight: '800',
    cursor: 'pointer',
    transition: 'transform 0.18s ease, box-shadow 0.18s ease',
    boxShadow: '0 12px 30px rgba(10,20,40,0.08)',
    flex: 1,
  },
  acceptButton: {
    background: 'linear-gradient(135deg, #1fd6a7 0%, #00d4aa 40%, #00b894 100%)',
    color: 'white',
    boxShadow: '0 14px 30px rgba(0, 212, 170, 0.16)',
  },
  rejectButton: {
    background: 'linear-gradient(135deg, #ff6b6b 0%, #ff4757 60%)',
    color: 'white',
    boxShadow: '0 14px 30px rgba(255, 71, 87, 0.18)',
  },
  cancelButton: {
    background: 'linear-gradient(135deg, #ff4757 0%, #ee5a6f 100%)',
    color: 'white',
    padding: '1rem 2.5rem',
    boxShadow: '0 8px 20px rgba(255, 71, 87, 0.3)',
  },
  callDialog: {
    background: 'linear-gradient(135deg, #ffffff 0%, #f8fafb 100%)',
    backdropFilter: 'blur(12px)',
    padding: '2.5rem 2rem',
    borderRadius: '24px',
    maxWidth: '480px',
    border: '1px solid rgba(255,255,255,0.8)',
    boxShadow: '0 30px 60px rgba(11, 26, 50, 0.3)',
    textAlign: 'center',
  },
  callHeader: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    marginBottom: '2rem',
  },
  callAvatar: {
    width: '98px',
    height: '98px',
    borderRadius: '50%',
    background: 'radial-gradient(circle at 30% 25%, #46b8ff 0%, #0084ff 40%, #0063d8 100%)',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '2.1rem',
    fontWeight: '900',
    marginBottom: '1.2rem',
    boxShadow: '0 12px 34px rgba(3, 102, 255, 0.22), 0 0 0 6px rgba(0,136,255,0.05)',
    animation: 'ring 1.8s infinite ease-in-out',
  },
  callDetails: {
    margin: '0',
  },
  callPeerName: {
    margin: '0 0 0.3rem 0',
    fontSize: '1.5rem',
    color: '#0a0e27',
    fontWeight: '800',
  },
  callDuration: {
    margin: '0.2rem 0',
    fontSize: '1.8rem',
    color: '#0084ff',
    fontWeight: '700',
    fontFamily: 'monospace',
  },
  callStatus: {
    margin: '0.4rem 0 0 0',
    fontSize: '0.95rem',
    color: '#8899aa',
  },
  callControls: {
    display: 'flex',
    gap: '1.2rem',
    justifyContent: 'center',
    marginBottom: '1.8rem',
  },
  durationPill: {
    display: 'inline-block',
    background: 'linear-gradient(90deg, rgba(0,132,255,0.08), rgba(0,196,255,0.04))',
    color: 'var(--primary-1)',
    padding: '0.18rem 0.55rem',
    borderRadius: '999px',
    fontWeight: 800,
    letterSpacing: '0.6px',
    boxShadow: 'inset 0 -6px 18px rgba(2,80,200,0.03)',
  },
  controlButton: {
    width: '72px',
    height: '72px',
    borderRadius: '50%',
    border: 'none',
    background: '#fbfdff',
    fontSize: '1.9rem',
    cursor: 'pointer',
    transition: 'transform 0.18s ease, box-shadow 0.18s ease',
    boxShadow: '0 10px 26px rgba(6,18,40,0.06)',
  },
  controlButtonActive: {
    background: '#ff4757',
    boxShadow: '0 12px 28px rgba(255, 71, 87, 0.22)',
  },
  hangupButton: {
    width: '100%',
    padding: '1rem',
    background: 'linear-gradient(135deg, #ff6b6b 0%, #ff4757 60%)',
    color: 'white',
    border: 'none',
    borderRadius: '18px',
    fontSize: '1.1rem',
    fontWeight: '800',
    cursor: 'pointer',
    transition: 'transform 0.16s ease, box-shadow 0.16s ease',
    boxShadow: '0 18px 40px rgba(255, 71, 87, 0.18)',
  },
};
