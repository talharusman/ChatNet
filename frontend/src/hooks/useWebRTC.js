import { useEffect, useState, useRef, useCallback } from 'react';
import { getSocket } from '../socketClient';

const STUN_SERVERS = ['stun:stun.l.google.com:19302'];

/**
 * useWebRTC hook: manages WebRTC peer connection and signaling.
 * States: idle | calling | incoming | in-call | ended
 */
export function useWebRTC(currentUserId, socketReady) {
  const [callState, setCallState] = useState('idle'); // idle | calling | incoming | in-call | ended
  const [remoteUser, setRemoteUser] = useState(null); // { id, name, username, display_name }
  const [error, setError] = useState(null);
  const [isMuted, setIsMuted] = useState(false);

  const peerConnectionRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const remoteUserIdRef = useRef(null);
  const incomingOfferReadyRef = useRef(Promise.resolve());
  const incomingOfferReadyResolveRef = useRef(null);
  const muteStateRef = useRef(false);

  // Get RTCPeerConnection
  const createPeerConnection = useCallback(() => {
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: STUN_SERVERS }],
    });

    // Handle ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        const socket = getSocket();
        const targetUserId = remoteUserIdRef.current;
        if (!targetUserId) return;

        socket?.emit('call:ice-candidate', {
          toUserId: targetUserId,
          fromUserId: currentUserId,
          candidate: event.candidate,
        });
      }
    };

    // Handle remote stream
    pc.ontrack = (event) => {
      console.log('Received remote track:', event.track.kind, 'Streams:', event.streams.length);
      if (event.streams && event.streams.length > 0) {
        remoteStreamRef.current = event.streams[0];
        console.log('Remote stream set, tracks:', remoteStreamRef.current.getTracks().map(t => t.kind));
        
        // Try to attach immediately if audio element is ready
        if (remoteAudioRef.current) {
          remoteAudioRef.current.srcObject = remoteStreamRef.current;
          console.log('Remote stream attached to audio element');
          remoteAudioRef.current.play?.().catch((err) => {
            console.warn('Failed to auto-play remote audio:', err.message);
          });
        } else {
          console.warn('Audio element not yet available, will attach when ready');
        }
      }
    };

    // Handle connection state changes
    pc.onconnectionstatechange = () => {
      console.log('Connection state:', pc.connectionState);
      if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
        setError('Connection failed');
        endCall();
      }
    };

    return pc;
  }, [currentUserId]);

  // If remote stream arrives before the audio element mounts, attach it when ref becomes available.
  useEffect(() => {
    if (remoteAudioRef.current && remoteStreamRef.current) {
      console.log('Attaching remote stream to audio element (from useEffect)');
      remoteAudioRef.current.srcObject = remoteStreamRef.current;
      remoteAudioRef.current.play?.().catch((err) => {
        console.warn('Audio autoplay failed (expected in some browsers):', err.message);
      });
    }

    // Handle tab visibility - resume audio when tab comes back into focus
    const handleVisibilityChange = () => {
      if (!document.hidden && remoteAudioRef.current && remoteStreamRef.current) {
        console.log('Tab visible, resuming audio playback');
        remoteAudioRef.current.play?.().catch(() => {
          // Silently handle autoplay restrictions
        });
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [callState, remoteAudioRef]);

  // Initiate a call
  const startCall = useCallback(
    async (targetUserId) => {
      try {
        setError(null);
        setCallState('calling');
        setRemoteUser({ id: targetUserId });
        remoteUserIdRef.current = targetUserId;
        console.log('Starting call to:', targetUserId);

        // Get microphone access with enhanced audio constraints
        localStreamRef.current = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        console.log('Local audio stream obtained, tracks:', localStreamRef.current.getTracks().map(t => t.kind));

        // Create peer connection
        const pc = createPeerConnection();
        peerConnectionRef.current = pc;

        // Add local stream tracks
        localStreamRef.current.getTracks().forEach((track) => {
          pc.addTrack(track, localStreamRef.current);
          console.log('Added local track:', track.kind);
        });

        // Create and send offer
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        console.log('Offer created and set as local description');

        const socket = getSocket();
        socket?.emit('call:offer', {
          toUserId: targetUserId,
          fromUserId: currentUserId,
          offer: pc.localDescription,
        });
      } catch (err) {
        console.error('Call initiation failed:', err.message);
        setError(`Call failed: ${err.message}. Check microphone permissions.`);
        setCallState('idle');
      }
    },
    [currentUserId, createPeerConnection]
  );

  // Accept incoming call
  const acceptCall = useCallback(async () => {
    try {
      setError(null);
      console.log('Accepting incoming call');

      await incomingOfferReadyRef.current;
      console.log('Remote offer is ready');

      // Try to get microphone access, but don't block accepting the call if permission is denied.
      localStreamRef.current = null;
      try {
        localStreamRef.current = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        console.log('Local audio stream obtained for accept, tracks:', localStreamRef.current.getTracks().map(t => t.kind));
      } catch (micErr) {
        console.warn('Microphone access unavailable, accepting call in listen-only mode:', micErr.message);
        setError('Microphone access denied. You joined the call in listen-only mode.');
      }

      const pc = peerConnectionRef.current;
      if (!pc) {
        throw new Error('No peer connection');
      }

      // Add local stream tracks only when mic access is available.
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          pc.addTrack(track, localStreamRef.current);
          console.log('Added local track to answerer:', track.kind);
        });
      } else {
        console.log('No local stream available, accepting in listen-only mode');
      }

      // Create and send answer
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      console.log('Answer created and set as local description');

      const socket = getSocket();
      socket?.emit('call:answer', {
        toUserId: remoteUserIdRef.current,
        fromUserId: currentUserId,
        answer: pc.localDescription,
      });

      setCallState('in-call');
    } catch (err) {
      console.error('Call acceptance failed:', err.message);
      setError(`Call failed: ${err.message}. Check microphone permissions.`);
      setCallState('incoming');
    }
  }, [currentUserId, remoteUser?.id]);

  // Reject incoming call
  const rejectCall = useCallback(() => {
    const socket = getSocket();
    socket?.emit('call:end', {
      toUserId: remoteUserIdRef.current,
      fromUserId: currentUserId,
    });
    setCallState('idle');
    setRemoteUser(null);
    remoteUserIdRef.current = null;
  }, [currentUserId]);

  // Mute local audio
  const toggleMute = useCallback(() => {
    if (localStreamRef.current) {
      const audioTracks = localStreamRef.current.getAudioTracks();
      const newMuteState = !muteStateRef.current;
      audioTracks.forEach((track) => {
        track.enabled = !newMuteState;
      });
      muteStateRef.current = newMuteState;
      setIsMuted(newMuteState);
      console.log(`Audio ${newMuteState ? 'muted' : 'unmuted'}`);
      return newMuteState;
    }
    return muteStateRef.current;
  }, []);

  const endCall = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }

    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }

    const socket = getSocket();
    if (remoteUserIdRef.current) {
      socket?.emit('call:end', {
        toUserId: remoteUserIdRef.current,
        fromUserId: currentUserId,
      });
    }

    setCallState('idle');
    setRemoteUser(null);
    remoteUserIdRef.current = null;
    muteStateRef.current = false;
  }, [currentUserId]);

  // Listen for incoming call offer
  useEffect(() => {
    const socket = getSocket();
    if (!socket) {
      return;
    }

    const handleCallOffer = async ({ offer, fromUserId, fromUser }) => {
      console.log('Received call offer from', fromUserId);
      setRemoteUser(fromUser);
      remoteUserIdRef.current = fromUserId;
      setCallState('incoming');

      incomingOfferReadyRef.current = new Promise((resolve) => {
        incomingOfferReadyResolveRef.current = resolve;
      });

      // Create peer connection and set remote description
      const pc = createPeerConnection();
      peerConnectionRef.current = pc;

      try {
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        incomingOfferReadyResolveRef.current?.();
      } catch (err) {
        console.error('Failed to set remote description:', err);
        setError(err.message);
        incomingOfferReadyResolveRef.current?.();
      }
    };

    const handleCallAnswer = async ({ answer, fromUserId }) => {
      console.log('Received call answer from', fromUserId);
      const pc = peerConnectionRef.current;
      if (pc && pc.remoteDescription === null) {
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(answer));
          console.log('Remote description set for caller');
          setCallState('in-call');
        } catch (err) {
          console.error('Failed to set remote description:', err);
          setError(err.message);
        }
      }
    };

    const handleIceCandidate = async ({ candidate, fromUserId }) => {
      console.log('Received ICE candidate from', fromUserId, 'candidate type:', candidate?.candidate?.split(' ')[7]);
      const pc = peerConnectionRef.current;
      if (pc && candidate) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
          console.log('ICE candidate added');
        } catch (err) {
          console.error('Failed to add ICE candidate:', err);
        }
      }
    };

    const handleCallEnd = ({ fromUserId }) => {
      console.log('Call ended by', fromUserId);
      endCall();
    };

    socket.on('call:offer', handleCallOffer);
    socket.on('call:answer', handleCallAnswer);
    socket.on('call:ice-candidate', handleIceCandidate);
    socket.on('call:end', handleCallEnd);

    return () => {
      socket.off('call:offer', handleCallOffer);
      socket.off('call:answer', handleCallAnswer);
      socket.off('call:ice-candidate', handleIceCandidate);
      socket.off('call:end', handleCallEnd);
    };
  }, [createPeerConnection, endCall, socketReady]);

  return {
    callState,
    remoteUser,
    error,
    isMuted,
    startCall,
    acceptCall,
    rejectCall,
    endCall,
    toggleMute,
    localStreamRef,
    remoteAudioRef,
  };
}
