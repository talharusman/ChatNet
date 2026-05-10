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

  const peerConnectionRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const remoteUserIdRef = useRef(null);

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
      console.log('Received remote track:', event.track.kind);
      remoteStreamRef.current = event.streams[0];
      if (remoteAudioRef.current) {
        remoteAudioRef.current.srcObject = remoteStreamRef.current;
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
      remoteAudioRef.current.srcObject = remoteStreamRef.current;
      remoteAudioRef.current.play?.().catch((err) => {
        console.warn('Audio autoplay failed (expected in some browsers):', err.message);
      });
    }

    // Handle tab visibility - resume audio when tab comes back into focus
    const handleVisibilityChange = () => {
      if (!document.hidden && remoteAudioRef.current && remoteStreamRef.current) {
        remoteAudioRef.current.play?.().catch(() => {
          // Silently handle autoplay restrictions
        });
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [callState]);

  // Initiate a call
  const startCall = useCallback(
    async (targetUserId) => {
      try {
        setError(null);
        setCallState('calling');
        setRemoteUser({ id: targetUserId });
        remoteUserIdRef.current = targetUserId;

        // Get microphone access with enhanced audio constraints
        localStreamRef.current = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });

        // Create peer connection
        const pc = createPeerConnection();
        peerConnectionRef.current = pc;

        // Add local stream tracks
        localStreamRef.current.getTracks().forEach((track) => {
          pc.addTrack(track, localStreamRef.current);
        });

        // Create and send offer
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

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
      setCallState('in-call');

      // Get microphone access with enhanced audio constraints
      localStreamRef.current = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      const pc = peerConnectionRef.current;
      if (!pc) {
        throw new Error('No peer connection');
      }

      // Add local stream tracks
      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current);
      });

      // Create and send answer
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      const socket = getSocket();
      socket?.emit('call:answer', {
        toUserId: remoteUserIdRef.current,
        fromUserId: currentUserId,
        answer: pc.localDescription,
      });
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

  // End call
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

      // Create peer connection and set remote description
      const pc = createPeerConnection();
      peerConnectionRef.current = pc;

      try {
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
      } catch (err) {
        console.error('Failed to set remote description:', err);
        setError(err.message);
      }
    };

    const handleCallAnswer = async ({ answer, fromUserId }) => {
      console.log('Received call answer from', fromUserId);
      const pc = peerConnectionRef.current;
      if (pc && pc.remoteDescription === null) {
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(answer));
          setCallState('in-call');
        } catch (err) {
          console.error('Failed to set remote description:', err);
          setError(err.message);
        }
      }
    };

    const handleIceCandidate = async ({ candidate, fromUserId }) => {
      console.log('Received ICE candidate from', fromUserId);
      const pc = peerConnectionRef.current;
      if (pc && candidate) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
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
    startCall,
    acceptCall,
    rejectCall,
    endCall,
    localStreamRef,
    remoteAudioRef,
  };
}
