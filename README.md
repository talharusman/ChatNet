## ChatNet – Computer Networks Project

**ChatNet** is a web-based chat and voice calling application built for a Computer Networks course. It demonstrates real-time messaging, WebRTC-based voice calls, and sets the foundation for later network performance analysis (latency, jitter, throughput, packet loss).

### Project structure

- **backend**: Node.js + Express + Socket.io server for:
  - Real-time text chat rooms
  - User presence (online/offline)
  - WebRTC signaling (offer/answer/ICE)
- **frontend**: React (Vite) SPA for:
  - Auth (Supabase email/password)
  - 1-1 user search and direct messaging
  - Image messages (via Supabase Storage)
  - Voice notes (recorded audio messages via Supabase Storage)

### How to run (development)

1. **Backend**

   ```bash
   cd backend
   npm install        # already done once, repeat if needed
   npm run dev        # or: npm start
   ```

   The backend listens on `http://localhost:4000` by default.

2. **Frontend**

   ```bash
   cd frontend
   npm install        # already done once, repeat if needed
   npm run dev
   ```

   Vite will show a URL such as `http://localhost:5173`. Open it in your browser.

### Quick usage guide (current phase)

- Open **two browser windows** (or two different browsers).
- In each window:
  - Enter a display name.
  - Use the same room ID (default `room-1`) and click **Join room**.
  - You should see each other appear in the **Online users** list.
  - Send messages; they appear in real time for both users.
- For a **voice call demo**:
  - Each user’s ID is shown in the online user list (e.g. `user-1234`).
  - In one window, type the other user’s ID into **Peer user ID to call**, then click **Start call**.
  - Grant microphone permissions when the browser asks.

> Note: WebRTC audio currently uses a public STUN server (`stun:stun.l.google.com:19302`). A TURN server and HTTPS/DTLS hardening can be added in later phases.

### Planned phases

- **Phase 1 – Core Chat System (implemented)**  
  - Room-based text chat via Socket.io  
  - Simple user status (online/offline) broadcasting

- **Phase 2 – WebRTC Voice Integration (basic skeleton implemented)**  
  - Socket.io signaling for offer/answer/ICE  
  - Peer connection establishment using STUN (TURN can be added)

- **Phase 3 – Network Performance & QoS Analysis (to be added)**  
  - Collect metrics from `RTCPeerConnection.getStats()` (latency, jitter, bitrate, packet loss)  
  - Visualize metrics in the UI and export data for the final report  
  - Capture and analyze traffic using Wireshark (signaling + STUN/TURN/DTLS-SRTP)

This starting point is intentionally simple and deterministic so you can extend it step by step for your course deliverables.


