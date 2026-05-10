# ChatNet Implementation Verification Checklist

Use this list to verify all features work correctly after setup.

## Prerequisites

- Supabase project configured (see SUPABASE_SETUP.md)
- Backend running on <http://localhost:4000>
- Frontend running on <http://localhost:5173>

---

## Phase 1: Authentication & Session

- [ ] **Signup**: Register with email, password, username, display name
  - Frontend should create user in Supabase auth
  - Frontend should create row in profiles table
  - Should redirect to chat page after success
  
- [ ] **Login**: Login with registered email and password
  - Check browser console: look for "Socket connected" log
  - Should emit `user:join` event
  
- [ ] **Logout**: Click logout button
  - Should disconnect socket
  - Should redirect to login page
  
- [ ] **Session Persistence**: Refresh page while logged in
  - Should remain logged in
  - Socket should reconnect automatically

- [ ] **Message History Persistence**: Send a message, refresh, and reopen the chat
  - Previously sent text and image messages should still be visible
  - The last conversation should be selectable even if the peer is offline

---

## Phase 2: Presence Management

- [ ] **Initial Online List**: After login, sidebar shows other online users
  - Check browser Network tab: should see `presence:initial` event received
  - List shows usernames and display names correctly
  
- [ ] **Join Update**: Open new browser tab, register as different user
  - Existing user's sidebar should update with new user
  - Check console: look for `presence:update` with `type: 'join'`
  
- [ ] **Leave Update**: Close one of the browser tabs
  - Other user's sidebar should remove that user
  - Check console: look for `presence:update` with `type: 'leave'`
  
- [ ] **Multi-Session**: Same user in two tabs
  - Both tabs should see user in presence list (only once)
  - When one tab joins, presence broadcasts correctly

---

## Phase 3: Direct Messaging (Text)

- [ ] **Select User**: Click on user in sidebar
  - MessageThread component should show (header with user info, messages area)
  - MessageInput form should appear
  
- [ ] **Send Message**: Type and send text message
  - Message should appear in both sender and receiver's message list
  - Check Network tab: should see `dm:message` event emitted and received
  
- [ ] **Multiple Conversations**: Open DM with user A, then user B
  - Switching between users should show correct message history for each
  - History should remain after refresh and page reload
  
- [ ] **Timestamps**: Messages should show timestamp
  - Format should be readable (HH:MM:SS) or similar

---

## Phase 4: WebRTC Voice Call (Basic)

- [ ] **Incoming Call Dialog**: When peer calls you
  - Popup should appear with caller's name/avatar
  - Should have Accept and Reject buttons
  
- [ ] **Call Initiation**: Click "📞 Call" button
  - Browser should request microphone permission
  - Button should be disabled during call
  
- [ ] **Call Acceptance**: Click Accept on incoming call
  - Both peers should be in "in-call" state
  - Remote peer's audio should be playing (check audio element)
  
- [ ] **Call Rejection**: Click Reject on incoming call
  - Dialog should close
  - Both peers should return to idle state
  
- [ ] **Call Termination**: Click "End Call" during active call
  - Audio playback should stop
  - Both peers should return to idle state
  - Microphone stream should be released (browser indicator off)

---

## Phase 5: Multi-User Scenario

- [ ] **Three Users**: Register three different users
  - Each user sees the others online
  - Can message and call between any pair
  
- [ ] **Concurrent Calls**: User A calls B, user B calls C
  - Each call should be independent
  - No crosstalk or interference

---

## Backend-Specific Checks

- [ ] **Console Logs**: Backend terminal should show:
  - `Socket connected: <socketId>`
  - `User joined: {id, username, display_name}`
  - `presence:update` broadcasts on join/leave
  - `dm:message` routing logs
  - `Call offer/answer` logs
  
- [ ] **Error Handling**:
  - Try opening socket without JWT token: should reject with "No auth token provided"
  - Try accessing with invalid token: should reject with "Invalid or expired token"
  
- [ ] **Supabase Integration**:
  - User profile should be fetched from Supabase on join
  - If Supabase is down, backend should log warning but continue (uses client-provided data)

---

## Security Checks

- [ ] **Auth Enforcement**:
  - Cannot access chat page without logging in
  - Logging out clears session
  
- [ ] **JWT Validation**:
  - Backend rejects socket connections without valid JWT
  - Modifying JWT in DevTools breaks connection
  
- [ ] **User Isolation**:
  - User A cannot impersonate user B (sending `fromUserId` mismatch is rejected)
  - Messages only routed to intended recipient

---

## Performance Checks

- [ ] **Latency**: Send 10 messages rapidly
  - Should all arrive without loss
  - Latency should be < 100ms in local network
  
- [ ] **Memory**: Run for 5+ minutes
  - No memory leak in browser console
  - Backend process memory should be stable
  
- [ ] **Reconnection**: Disable network (offline mode) in DevTools
  - After 30 seconds, socket should attempt reconnect
  - Enable network again: should reconnect automatically

---

## Optional: Media Messaging (Future)

- [ ] **Image Upload**: Click 📎 button (when implemented)
  - File picker should open
  - Image should upload to Supabase storage
  - Message should show image thumbnail
  
- [ ] **Voice Note**: Click 🎤 button (when implemented)
  - Recording indicator should appear
  - Click stop recording
  - Audio should upload and message should show audio player

---

## Summary

**Total Test Cases**: 25+  
**Must Pass**: All authentication, presence, messaging, and call flow tests  
**Nice to Have**: Performance, security, media messaging checks

If all items above pass, the ChatNet implementation is complete and functional for the course project requirements.
