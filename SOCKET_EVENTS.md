# ChatNet Socket.io Event Contracts

This document defines the canonical structure of all Socket.io events exchanged between client and server.

---

## Authentication & Presence

### `user:join` (Client → Server)
**Emitted by**: Client on socket connection after authentication.  
**Triggered by**: useAuth hook detecting valid Supabase session.

```javascript
socket.emit('user:join', {
  id: string,              // UUID from Supabase auth.uid
  username: string,        // unique username (e.g., "alice")
  display_name: string,    // display name (e.g., "Alice Smith")
  name: string             // (deprecated, alias for display_name)
});
```

**Server side**: Backend verifies JWT token embedded in socket handshake; rejects if unauthenticated. Calls `addUserSocket(user, socket.id)` and broadcasts `presence:update` `type: 'join'`, then sends `presence:initial` to the joining user.

---

### `presence:initial` (Server → Client)
**Emitted by**: Server on `user:join`.  
**Delivered to**: The newly joined user only.

```javascript
socket.on('presence:initial', (onlineUsers) => {
  // onlineUsers is Array<{ id, username, display_name, name }>
  // Represents all currently connected users (excluding the recipient).
});
```

---

### `presence:update` (Server → Broadcast)
**Emitted by**: Server on socket connect or disconnect.  
**Delivered to**: All connected users.

```javascript
socket.on('presence:update', (payload) => {
  // payload shape:
  // {
  //   type: 'join' | 'leave',
  //   user: { id, username, display_name, name }
  // }
});
```

---

## Messaging

### `dm:message` (Client ↔ Server ↔ Client)
**Emitted by**: Client when sending a direct message.

```javascript
socket.emit('dm:message', {
  toUserId: string,        // UUID of recipient
  fromUserId: string,      // UUID of sender (from session, for validation)
  message: {
    type: 'text' | 'image' | 'audio',
    text?: string,         // for type='text'
    imageUrl?: string,     // for type='image' (public Supabase Storage URL)
    audioUrl?: string,     // for type='audio' (public Supabase Storage URL)
    timestamp: number      // milliseconds since epoch
  }
});
```

**Server behavior**:
1. Validates `toUserId` exists in `userSockets`.
2. Emits to recipient via `emitToUser(toUserId, 'dm:message', message)`.
3. Echoes back to sender via `emitToUser(fromUserId, 'dm:message', message)` for local state sync.

**Client side**: useMessages hook receives event and updates message state for the peer thread.

---

## WebRTC Signaling

### `call:offer` (Client → Server → Client)
**Emitted by**: Caller when initiating a voice call.

```javascript
socket.emit('call:offer', {
  toUserId: string,        // UUID of callee
  fromUserId: string,      // UUID of caller (for validation)
  offer: RTCSessionDescription  // SDP offer (serializable)
});
```

**Server behavior**: Relays to recipient with added sender info.

**Server emits to recipient**:
```javascript
socket.on('call:offer', (payload) => {
  // payload: { offer, fromUserId, fromUser: { id, name, username, display_name } }
});
```

---

### `call:answer` (Client → Server → Client)
**Emitted by**: Callee when accepting a call.

```javascript
socket.emit('call:answer', {
  toUserId: string,        // UUID of caller
  fromUserId: string,      // UUID of callee (for validation)
  answer: RTCSessionDescription  // SDP answer
});
```

**Server behavior**: Relays to caller.

**Server emits to recipient**:
```javascript
socket.on('call:answer', (payload) => {
  // payload: { answer, fromUserId }
});
```

---

### `call:ice-candidate` (Client → Server → Client)
**Emitted by**: Either peer when discovering ICE candidates.

```javascript
socket.emit('call:ice-candidate', {
  toUserId: string,        // UUID of recipient
  fromUserId: string,      // UUID of sender
  candidate: RTCIceCandidate  // single ICE candidate (serializable)
});
```

**Server behavior**: Relays to recipient.

**Server emits to recipient**:
```javascript
socket.on('call:ice-candidate', (payload) => {
  // payload: { candidate, fromUserId }
});
```

---

### `call:end` (Client → Server → Client)
**Emitted by**: Either peer when ending a call.

```javascript
socket.emit('call:end', {
  toUserId: string,        // UUID of other peer
  fromUserId: string       // UUID of sender
});
```

**Server behavior**: Relays to other peer.

**Server emits to recipient**:
```javascript
socket.on('call:end', (payload) => {
  // payload: { fromUserId }
});
```

---

## Error & ACK (Future Enhancement)

Not yet implemented; reserved for future versions:
- `error` event for validation/delivery failures.
- Message acknowledgments to ensure delivery.

---

## Validation Rules

**All events**:
- Client must send `fromUserId` matching the authenticated session ID; server validates and rejects if mismatch.
- Backend rejects events from unauthenticated sockets before any listener is invoked.
- Server validates `toUserId` exists in `userSockets` before emitting (silent drop if user offline).

**DM messages**:
- `timestamp` must be milliseconds since epoch; client computes.
- For image/audio, URL must be a valid Supabase public Storage URL.

**WebRTC events**:
- `offer` and `answer` must be valid SDP strings.
- `candidate` must be a valid ICE candidate object or null (end-of-candidates).

