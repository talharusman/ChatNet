# ChatNet Quick Start Guide

Get ChatNet running in 5 minutes.

## Step 1: Supabase Setup (5 minutes)

1. Go to https://supabase.com and create a new project
2. Copy your **Project URL** and **Anon Public Key** from Project Settings > API
3. Enable **Email/Password** auth in Authentication > Providers
4. In SQL Query editor, run:
   ```sql
   create table if not exists public.profiles (
     id uuid primary key references auth.users (id) on delete cascade,
     username text unique not null,
     display_name text
   );
   alter table public.profiles disable row level security;
   ```
5. Create two storage buckets:
   - Name: `chat-images`, Public: ON
   - Name: `chat-voice`, Public: ON

## Step 2: Backend Setup (2 minutes)

```bash
cd backend
cp .env.example .env

# Edit .env and fill in:
# SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
# SUPABASE_SERVICE_ROLE_KEY=your_key_here

npm install
npm run dev
```

✅ Backend running on http://localhost:4000

## Step 3: Frontend Setup (2 minutes)

```bash
cd frontend
cp .env.example .env

# Edit .env and fill in:
# VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
# VITE_SUPABASE_ANON_KEY=your_key_here

npm install
npm run dev
```

✅ Frontend running on http://localhost:5173

## Step 4: Test (1 minute)

1. Open **two browser windows** to http://localhost:5173
2. **Window 1**: Register as alice@test.com / alice / Alice
3. **Window 2**: Register as bob@test.com / bob / Bob
4. Both should see each other online immediately
5. Click to open DM and send a message
6. Click "📞 Call" to test voice calls (grant mic permission)

## Done! 🎉

You now have a fully functional real-time chat and voice call app.

### Troubleshooting

| Issue | Solution |
|-------|----------|
| "Cannot find module '@supabase/supabase-js'" | Run `npm install` in that folder |
| Socket won't connect | Check VITE_SOCKET_URL is http://localhost:4000 |
| Auth fails | Verify Supabase credentials in .env files |
| Microphone needs permission | Allow it in browser permission dialog |

### Next Steps

- See [README_NEW.md](README_NEW.md) for full documentation
- See [SOCKET_EVENTS.md](SOCKET_EVENTS.md) for event contracts
- See [VERIFICATION_CHECKLIST.md](VERIFICATION_CHECKLIST.md) to validate features
