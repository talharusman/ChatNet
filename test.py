# Create a Word document (.docx) with the provided project plan
from docx import Document

content = """
Plan: Full ChatNet Feature Implementation

Stack:
React 19 + Vite (frontend)
Node.js + Express + Socket.io (backend)
Supabase (auth, database, file storage)
WebRTC + STUN (voice)
Tailwind CSS (styling)

Feature 1 — User Authentication
What:
Registration and login screens. After login the user profile is stored in Supabase and the Socket.io connection is established.

How:
Use supabase.auth.signUp({ email, password }) for registration
Use supabase.auth.signInWithPassword({ email, password }) for login
On first sign-up, INSERT a row into the profiles table (id = auth UUID, username, display_name) via the Supabase JS client
supabase.auth.onAuthStateChange() listener in useAuth.js keeps session reactive — if no session, redirect to AuthPage; if session exists, go to ChatPage
Logout calls supabase.auth.signOut() and disconnects the socket

Files to create:
frontend/src/supabaseClient.js — Supabase singleton (reads VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY from .env)
frontend/src/hooks/useAuth.js — session state, login/register/logout functions
frontend/src/pages/AuthPage.jsx — two-tab form (Login / Register) with Tailwind styling

Backend involvement:
None — Supabase handles auth entirely in the cloud.

Feature 2 — Real-Time Text Messaging
What:
Users select another online user and exchange instant text messages. Supports plain text, image attachments, and voice note attachments.

How:
Socket emits dm:message → backend relays it to recipient AND echoes to sender
Message shape:
{ fromUserId, toUserId, text, type: 'text'|'image'|'audio', imageUrl?, audioUrl?, timestamp }

useMessages.js hook stores per-peer message arrays in a Map inside React state, populated by listening to socket.on('dm:message', ...)

Image upload:
file picker → supabase.storage.from('chat-images').upload(...) → get public URL → send as { type: 'image', imageUrl }

Voice note:
browser MediaRecorder API records mic → .webm blob → upload to chat-voice bucket → send as { type: 'audio', audioUrl }

Emoji picker:
Uses emoji-picker-react package appended into the text input

Files to create:
frontend/src/socketClient.js — Socket.io singleton connecting to http://localhost:4000
frontend/src/hooks/useMessages.js — send + receive DMs, per-peer thread state
frontend/src/components/chat/MessageThread.jsx — scrollable list of MessageBubble components
frontend/src/components/chat/MessageBubble.jsx — renders text, image, or audio depending on type
frontend/src/components/chat/MessageInput.jsx — text field + emoji button + file upload button + voice record button + send button

Feature 3 — Online User Detection
What:
A sidebar shows all users currently connected to the server. Updates live as users join or leave.

How:
On socket connect: backend emits presence:initial (full list) to the newly connected user
When any user joins/leaves: backend broadcasts presence:update { type: 'join'|'leave', user } to all

usePresence.js hook merges these events into a onlineUsers array in state

Sidebar renders each online user as a clickable row; clicking opens that user's DM thread

Files to create:
frontend/src/hooks/usePresence.js — listens to presence:initial + presence:update, maintains live list
frontend/src/components/layout/Sidebar.jsx — renders avatar, display name, username, green online dot for each user

Feature 4 — Voice Call Initiation, Real-Time Audio & Call Handling
What:
Any online user can be called. The callee sees an incoming call popup. They can accept (full-duplex audio starts) or reject. Either party can hang up mid-call.

How (WebRTC flow):
Caller clicks Call → getUserMedia({ audio: true }) captures mic
Create RTCPeerConnection with STUN server stun:stun.l.google.com:19302
Create SDP offer
socket.emit('call:offer', { toUserId, offer, fromUserId })

Backend relays the offer to the callee's socket

Callee receives call:offer → show CallDialog.jsx

Reject path:
callee emits call:end → backend relays → caller's RTCPeerConnection is closed

Accept path:
callee calls getUserMedia
creates RTCPeerConnection
sets remote description from offer
creates SDP answer
socket.emit('call:answer', { toUserId, answer, fromUserId })

ICE candidates exchanged via call:ice-candidate events

Once connected:
ontrack fires → attach event.streams[0] to <audio autoPlay>

Hang up:
Either side emits call:end → both sides close connection and stop media tracks

Session Management:
Call state tracked in useWebRTC.js (idle | calling | incoming | in-call)

Files to create:
frontend/src/hooks/useWebRTC.js — full WebRTC lifecycle
frontend/src/components/call/CallDialog.jsx — incoming call popup with Accept / Reject buttons
frontend/src/components/call/ActiveCall.jsx — in-call overlay with mute and hang-up buttons

Feature 5 — Multi-Client Handling
What:
Server supports unlimited simultaneous users on concurrent socket connections.

How:
Backend uses two Maps:
onlineUsers (socketId → user)
userSockets (userId → Set of socketIds)

emitToUser() helper sends messages/calls to all sockets for a userId
Each Socket.io connection runs independently

Frontend requirement:
Do not auto-disconnect on window blur
Use { forceNew: false } in the Socket.io client
"""

doc = Document()
doc.add_heading("ChatNet Full Feature Implementation Plan", level=1)

for line in content.split("\n"):
    doc.add_paragraph(line)

path = "/mnt/data/chatnet_full_feature_plan.docx"
doc.save(path)

path