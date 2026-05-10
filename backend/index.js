require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const { createClient } = require('@supabase/supabase-js');

const app = express();
const PORT = process.env.PORT || 4000;

// Initialize Supabase client
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceRoleKey) {
  console.warn(
    'Warning: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not set. Backend Supabase features will be disabled.'
  );
}

const supabase = supabaseUrl
  ? createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
  : null;

app.use(cors());
app.use(express.json());

// Simple health check
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'ChatNet backend running' });
});

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
    methods: ['GET', 'POST'],
  },
});

// In-memory user tracking (for demo; can be backed by DB later)
const onlineUsers = new Map(); // socketId -> { id, username, display_name, name }
const userSockets = new Map(); // userId -> Set<socketId>
const MESSAGE_TABLE = 'messages';

function normalizeMessageRecord(record) {
  if (!record) return null;

  return {
    id: record.id,
    clientMessageId: record.client_message_id || null,
    fromUserId: record.from_user_id,
    toUserId: record.to_user_id,
    text: record.text ?? undefined,
    imageUrl: record.image_url ?? undefined,
    audioUrl: record.audio_url ?? undefined,
    type: record.type,
    timestamp: record.sent_at || Date.parse(record.created_at) || Date.now(),
  };
}

// Socket.io authentication middleware
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('No auth token provided'));
    }

    // Verify token with Supabase if available
    if (supabase) {
      const { data, error } = await supabase.auth.getUser(token);
      if (error || !data.user) {
        return next(new Error('Invalid or expired token'));
      }
      socket.userId = data.user.id;
    } else {
      // If Supabase not configured, allow connection (dev mode)
      console.warn('Supabase not configured; skipping JWT verification');
      socket.userId = null;
    }

    next();
  } catch (err) {
    next(new Error(`Auth error: ${err.message}`));
  }
});

function addUserSocket(user, socketId) {
  if (!user || !user.id) return;
  onlineUsers.set(socketId, user);
  if (!userSockets.has(user.id)) {
    userSockets.set(user.id, new Set());
  }
  userSockets.get(user.id).add(socketId);
}

function removeUserSocket(socketId) {
  const user = onlineUsers.get(socketId);
  if (!user) return null;
  onlineUsers.delete(socketId);
  const set = userSockets.get(user.id);
  if (set) {
    set.delete(socketId);
    if (set.size === 0) {
      userSockets.delete(user.id);
    }
  }
  return user;
}

function emitToUser(userId, event, payload) {
  const sockets = userSockets.get(userId);
  if (!sockets) return;
  sockets.forEach((sid) => {
    io.to(sid).emit(event, payload);
  });
}

io.on('connection', (socket) => {
  console.log('Socket connected:', socket.id);

  // Basic handshake: client sends user info after connecting
  socket.on('user:join', async (user) => {
    // user = { id, name, username, display_name }
    
    // Validate that user ID matches authenticated socket
    if (socket.userId && user.id !== socket.userId) {
      console.warn(
        `user:join mismatch: socket auth ${socket.userId} != payload ${user.id}. Rejecting.`
      );
      socket.emit('error', 'User ID mismatch');
      return;
    }

    // Optionally enrich user data from Supabase profiles
    if (supabase && user.id) {
      try {
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (!error && profile) {
          user.username = profile.username || user.username;
          user.display_name = profile.display_name || user.display_name;
          user.name = profile.display_name || user.display_name;
        } else if (error) {
          // Profile doesn't exist or query failed - continue with client-provided data
          console.log(`Profile not found for ${user.id}, using provided data`, error.message);
        }
      } catch (err) {
        console.error(`Failed to fetch profile for ${user.id}:`, err.message);
        // Continue anyway; use client-provided values
      }
    }

    addUserSocket(user, socket.id);
    console.log('User joined:', user);

    // Broadcast presence to everyone
    io.emit('presence:update', {
      type: 'join',
      user,
    });

    // Send current online list to this user
    const allOnline = Array.from(userSockets.keys()).map((uid) => {
      // pick first socket's user object
      const anySocketId = Array.from(userSockets.get(uid))[0];
      return onlineUsers.get(anySocketId);
    });
    emitToUser(user.id, 'presence:initial', allOnline);
  });

  // Direct message between two users
  socket.on('dm:message', async ({ toUserId, message }) => {
    // message = { fromUserId, toUserId, text?, imageUrl?, audioUrl?, type, timestamp, clientMessageId? }
    if (!toUserId || !message || !message.fromUserId) return;

    if (socket.userId && message.fromUserId !== socket.userId) {
      socket.emit('error', 'User ID mismatch');
      return;
    }

    const allowedTypes = new Set(['text', 'image', 'audio']);
    const messageType = allowedTypes.has(message.type) ? message.type : 'text';
    const sentAt = Number.isFinite(message.timestamp) ? message.timestamp : Date.now();
    const clientMessageId = message.clientMessageId || null;

    const messageRow = {
      from_user_id: message.fromUserId,
      to_user_id: toUserId,
      type: messageType,
      text: messageType === 'text' ? message.text || null : null,
      image_url: messageType === 'image' ? message.imageUrl || null : null,
      audio_url: messageType === 'audio' ? message.audioUrl || null : null,
      client_message_id: clientMessageId,
      sent_at: sentAt,
    };

    if (supabase) {
      try {
        const { data, error } = await supabase.from(MESSAGE_TABLE).insert(messageRow).select('*').single();

        if (error) {
          throw error;
        }

        const savedMessage = normalizeMessageRecord(data);
        emitToUser(toUserId, 'dm:message', savedMessage);
        emitToUser(message.fromUserId, 'dm:message', savedMessage);
        return;
      } catch (err) {
        console.error('Failed to persist DM message:', err.message);
      }
    }

    const fallbackMessage = {
      ...message,
      toUserId,
      timestamp: sentAt,
      clientMessageId,
    };

    emitToUser(toUserId, 'dm:message', fallbackMessage);
    emitToUser(message.fromUserId, 'dm:message', fallbackMessage);
  });

  // WebRTC Signaling Events
  // Call offer: when a user initiates a voice call
  socket.on('call:offer', ({ toUserId, offer, fromUserId }) => {
    if (!toUserId || !offer || !fromUserId) return;
    const fromUser = onlineUsers.get(socket.id);
    emitToUser(toUserId, 'call:offer', {
      offer,
      fromUserId,
      fromUser: fromUser ? { id: fromUser.id, name: fromUser.name, username: fromUser.username } : null,
    });
    console.log(`Call offer from ${fromUserId} to ${toUserId}`);
  });

  // Call answer: when a user accepts a call
  socket.on('call:answer', ({ toUserId, answer, fromUserId }) => {
    if (!toUserId || !answer || !fromUserId) return;
    emitToUser(toUserId, 'call:answer', {
      answer,
      fromUserId,
    });
    console.log(`Call answer from ${fromUserId} to ${toUserId}`);
  });

  // ICE candidate exchange: for NAT traversal
  socket.on('call:ice-candidate', ({ toUserId, candidate, fromUserId }) => {
    if (!toUserId || !candidate || !fromUserId) return;
    emitToUser(toUserId, 'call:ice-candidate', {
      candidate,
      fromUserId,
    });
  });

  // Call end: when a user hangs up
  socket.on('call:end', ({ toUserId, fromUserId }) => {
    if (!toUserId || !fromUserId) return;
    emitToUser(toUserId, 'call:end', {
      fromUserId,
    });
    console.log(`Call ended between ${fromUserId} and ${toUserId}`);
  });

  socket.on('disconnect', () => {
    const user = removeUserSocket(socket.id);
    if (user) {
      io.emit('presence:update', {
        type: 'leave',
        user,
      });
      console.log('User disconnected:', user);
    } else {
      console.log('Socket disconnected:', socket.id);
    }
  });
});

server.listen(PORT, () => {
  console.log(`ChatNet backend listening on port ${PORT}`);
});

