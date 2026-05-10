# ChatNet – Computer Networks Project

**ChatNet** is a web-based real-time chat and voice calling application built for a Computer Networks course. It demonstrates WebSocket-based messaging, WebRTC peer-to-peer audio, presence management, and distributed authentication.

## Features (Current Implementation)

✅ **User Authentication** — Supabase email/password signup and login  
✅ **Real-Time Presence** — Online user list with live join/leave updates  
✅ **Direct Messaging** — 1-1 instant text messages via Socket.io  
✅ **WebRTC Voice Calls** — Peer-to-peer audio calls with STUN server support  
🔄 **Media Messaging** — Image and voice note upload (UI components ready)  
🔄 **Multi-Session Support** — Multiple sockets per user (backend implementation complete)  

## Project Structure

```
.
├── backend/                    # Node.js + Express + Socket.io server
│   ├── index.js               # Main server with socket handlers & auth
│   ├── package.json
│   ├── .env.example           # backend environment template
│   └── node_modules/
├── frontend/                   # React 19 + Vite SPA
│   ├── src/
│   │   ├── main.jsx           # React entry point
│   │   ├── App.jsx            # Auth/Chat routing
│   │   ├── supabaseClient.js  # Supabase client singleton
│   │   ├── socketClient.js    # Socket.io client singleton
│   │   ├── hooks/             # Custom React hooks
│   │   │   ├── useAuth.js     # Supabase session & profiles
│   │   │   ├── usePresence.js # Online user list
│   │   │   ├── useMessages.js # DM conversation state
│   │   │   └── useWebRTC.js   # WebRTC peer connection
│   │   ├── pages/
│   │   │   ├── AuthPage.jsx   # Login/Register UI
│   │   │   └── ChatPage.jsx   # Main chat interface
│   │   └── components/
│   │       ├── layout/Sidebar.jsx              # User list
│   │       ├── chat/MessageThread.jsx          # Message display
│   │       ├── chat/MessageInput.jsx           # Send form
│   │       └── call/CallDialog.jsx             # Call UI
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json
│   ├── .env.example
│   └── node_modules/
├── SOCKET_EVENTS.md           # WebSocket event contracts
├── SUPABASE_SETUP.md          # Supabase configuration
└── README.md                  # This file
```

## Quick Start

### 1. Supabase Setup

Follow **[SUPABASE_SETUP.md](SUPABASE_SETUP.md)** to create:
- Supabase project with email/password auth
- `profiles` table (id, username, display_name)
- Storage buckets: `chat-images`, `chat-voice`
- RLS policies for authenticated upload and public read

### 2. Backend

```bash
cd backend
cp .env.example .env
# Edit .env with:
# SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
# SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
# PORT=4000

npm install
npm run dev
```

Backend runs on `http://localhost:4000`

### 3. Frontend

```bash
cd frontend
cp .env.example .env
# Edit .env with:
# VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
# VITE_SUPABASE_ANON_KEY=your_anon_key
# VITE_SOCKET_URL=http://localhost:4000

npm install
npm run dev
```

Frontend runs on `http://localhost:5173`

### 4. Test

1. Open two browser windows at `http://localhost:5173`
2. **Window 1**: Register with email `alice@example.com`, username `alice`, display name `Alice`
3. **Window 2**: Register with email `bob@example.com`, username `bob`, display name `Bob`
4. Both should see each other in the online users list
5. Click to open a DM thread and send text messages
6. Click "📞 Call" to initiate a voice call

## Architecture

### Three-Layer Design

| Layer | Technology | Responsibility |
|-------|-----------|-----------------|
| **Frontend** | React 19 + Vite | UI, session state, real-time events |
| **Application Server** | Node.js + Express + Socket.io | User registry, message routing, signaling |
| **Cloud Services** | Supabase | Auth, profiles database, file storage |

### Key Data Flows

#### Authentication
1. User registers email/password with Supabase
2. Backend stores profile row: `{id, username, display_name}`
3. On login, frontend gets JWT token from Supabase
4. Frontend connects Socket.io with JWT in handshake auth
5. Backend verifies token and trusts user identity

#### Presence (Online Users)
1. Client emits `user:join` after socket connection
2. Server broadcasts `presence:update {type: 'join', user}`
3. Server sends `presence:initial [allOnlineUsers]` to new client
4. On disconnect, server broadcasts `presence:update {type: 'leave', user}`

#### Direct Messages
1. Client emits `dm:message {toUserId, message: {text, type, timestamp}}`
2. Server validates `toUserId` exists and routes to their socket(s)
3. Server also echoes message back to sender (for UI sync)
4. Client listens to `dm:message` and updates conversation state

#### WebRTC Voice Call
1. Caller: `call:offer` with SDP offer
2. Server relays to callee, callee shows incoming call dialog
3. Callee: `call:answer` with SDP answer
4. Both sides exchange `call:ice-candidate` events for NAT traversal
5. Once connection established, `ontrack` attaches remote audio stream
6. Either side: `call:end` to hang up

### Protocol Reference

See **[SOCKET_EVENTS.md](SOCKET_EVENTS.md)** for detailed event schemas, validation rules, and error handling.

## Implementation Checklist

- ✅ Phase 1: Socket event contracts (SOCKET_EVENTS.md)
- ✅ Phase 2: Frontend auth + session + login/register UI
- ✅ Phase 3: Backend socket auth + Supabase integration
- ✅ Phase 4: usePresence + useMessages + Sidebar + MessageThread + MessageInput
- ✅ Phase 5: useWebRTC hook + WebRTC signaling + call dialogs
- ✅ Phase 6: Image/voice upload hooks (ready for UI integration)
- 🔄 Phase 7: Backend input validation + error handling + message acks
- 🔄 Phase 8: E2E tests + performance metrics + documentation

## Common Issues

| Issue | Solution |
|-------|----------|
| Socket connection fails | Check VITE_SOCKET_URL matches backend URL (default http://localhost:4000) |
| Auth fails | Verify VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in frontend/.env |
| Backend JWT error | Verify SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env |
| Microphone not working | Ensure localhost or HTTPS (browsers restrict mic access) |
| Two users don't see each other | Check browser console logs; verify both emitted `user:join` |

## Network Concepts Demonstrated

- **WebSockets** (`Socket.io`): Full-duplex, persistent connection
- **WebRTC**: P2P media transport with DTLS-SRTP encryption
- **STUN**: Discovering public IP for NAT traversal
- **JWT**: Stateless authentication tokens
- **SDP**: Session Description Protocol for media negotiation
- **ICE**: Interactive Connectivity Establishment for candidate exchange

## Development Tips

- **Hot Reload**: Changes to React code auto-refresh
- **Backend Logs**: Check terminal for `Socket connected`, `user:join`, event emissions
- **Browser DevTools**: Console tab shows all socket events and auth state
- **Network Tab**: Inspect WebSocket frames under `localhost:5173` → WS

## Future Enhancements

- Message history persistence in Supabase
- Typing indicators
- User search by username
- Offline message queue
- Call quality metrics (getStats())
- End-to-end encryption
- TURN server for restricted networks
- Screen sharing
- Group chat

## References

- [Socket.io Docs](https://socket.io/docs/)
- [WebRTC Docs](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API)
- [Supabase Auth](https://supabase.com/docs/guides/auth)
- [React Hooks](https://react.dev/reference/react/hooks)
