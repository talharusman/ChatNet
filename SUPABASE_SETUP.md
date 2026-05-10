# Supabase setup for ChatNet (auth, profiles, images, voice notes)

This guide explains **every step** needed to make Supabase work correctly with this project, including the **voice note** feature and **image uploads**.

Follow this in order. If any step is unclear, you can tell me which step number you’re on.

---

## 1. Create your Supabase project

1. Go to `https://supabase.com` and log in.
2. Click **New project**.
3. Choose:
   - **Name**: `chatnet` (or anything).
   - **Region**: closest to you.
   - **Database password**: choose and remember (not used in code right now).
4. Click **Create project** and wait until it finishes provisioning.

---

## 2. Get API URL and anon key (for frontend)

1. In your project, left sidebar → **Project Settings** → **API**.
2. Under **Project URL**, copy the URL (looks like `https://xxxx.supabase.co`).
3. Under **Project API keys**, find **anon public** and copy the **anon public key**.

Now, in your local project:

1. Open a terminal and go to the **frontend** folder:

   ```bash
   cd frontend
   ```

2. Create a file named `.env` (if it doesn’t exist) inside `frontend` with this content (replace the placeholders):

   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_ANON_PUBLIC_KEY_HERE
   ```

3. Stop and restart the frontend dev server:

   ```bash
   npm run dev
   ```

---

## 3. Enable email/password auth

1. In Supabase, left sidebar → **Authentication** → **Providers**.
2. Under **Email**:
   - Make sure **Email** is **Enabled**.
   - Save if necessary.

You can leave other providers (GitHub, Google, etc.) disabled.

---

## 4. Create the `profiles` table

The app expects a `profiles` table to store `username` and `display_name` for each user.

1. In Supabase, left sidebar → **SQL** → **New query**.
2. Paste this SQL and run it:

   ```sql
   create table if not exists public.profiles (
     id uuid primary key references auth.users (id) on delete cascade,
     username text unique not null,
     display_name text
   );
   ```

3. (Optional, but simplest for a class project) Disable Row Level Security (RLS) on `profiles`:

   ```sql
   alter table public.profiles disable row level security;
   ```

   This allows the app to create and read profile rows without extra policies.

---

### 4.5. Create the `messages` table

The app now stores direct messages in Postgres so they survive refreshes and later logins.

1. In Supabase, left sidebar → **SQL** → **New query**.
2. Paste this SQL and run it:

```sql
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  from_user_id uuid not null references auth.users (id) on delete cascade,
  to_user_id uuid not null references auth.users (id) on delete cascade,
  type text not null,
  text text,
  image_url text,
  audio_url text,
  client_message_id text,
  sent_at bigint not null,
  created_at timestamptz not null default now()
);

create index if not exists messages_thread_lookup
on public.messages (from_user_id, to_user_id, sent_at);

alter table public.messages enable row level security;
```

1. Add these policies so participants can read their own conversation and authenticated users can insert their own messages:

```sql
create policy if not exists "Read own messages"
on public.messages
for select
to authenticated
using (auth.uid() = from_user_id or auth.uid() = to_user_id);

create policy if not exists "Insert own messages"
on public.messages
for insert
to authenticated
with check (auth.uid() = from_user_id);
```

The backend uses the Supabase service role key, so it can write history even if the insert policy changes later. The select policy is what lets the frontend reload message history after a refresh.

---

## 5. Create storage buckets for images and voice notes

The app uses **two** buckets:

- `chat-images` – for image messages.
- `chat-voice` – for voice notes (audio files).

Do this for **each** bucket.

### 5.1. `chat-images` bucket

1. Left sidebar → **Storage** → **Create new bucket**.
2. Name: `chat-images`.
3. **Public bucket**: **ON**.
4. Create.

### 5.2. `chat-voice` bucket

1. Left sidebar → **Storage** → **Create new bucket**.
2. Name: `chat-voice`.
3. **Public bucket**: **ON**.
4. Create.

**Important:** Making a bucket public allows public **read** access, but **uploads** are still protected by RLS policies on `storage.objects`. That is why you are seeing:

> `new row violates row-level security policy`

We fix that next.

---

## 6. Fix RLS for storage (images and voice notes)

Supabase Storage is backed by the table `storage.objects`. RLS is **enabled** on this table. You must add policies so **authenticated users** can upload and read from your buckets.

We’ll add **four** policies:

- Allow authenticated users to **upload** to `chat-images`.
- Allow authenticated users to **upload** to `chat-voice`.
- Allow public **read** of `chat-images`.
- Allow public **read** of `chat-voice`.

> Note: You are logged in via email/password, so your role in Supabase is `authenticated`. The policies must at least allow `authenticated` (or `public`) for INSERT.

### 6.1. Open the SQL editor

1. Left sidebar → **SQL** → **New query**.

### 6.2. Insert policies for uploads

Paste this SQL and run it **once**:

```sql
-- Allow authenticated users to upload images to chat-images
create policy if not exists "Allow authenticated upload images"
on storage.objects
for insert
to authenticated
with check (bucket_id = 'chat-images');

-- Allow authenticated users to upload voice to chat-voice
create policy if not exists "Allow authenticated upload voice"
on storage.objects
for insert
to authenticated
with check (bucket_id = 'chat-voice');
```

### 6.3. Insert policies for reads (public access)

For public **read** (so URLs work without a token), run:

```sql
-- Allow anyone (public) to read images from chat-images
create policy if not exists "Allow public read images"
on storage.objects
for select
to public
using (bucket_id = 'chat-images');

-- Allow anyone (public) to read audio from chat-voice
create policy if not exists "Allow public read voice"
on storage.objects
for select
to public
using (bucket_id = 'chat-voice');
```

> If you prefer only logged-in users to read the files, change `to public` to `to authenticated` in the `select` policies.

### 6.4. Confirm policies

1. Left sidebar → **Authentication** → **Policies**, or **Database** → **Policies**.
2. Find the table `storage.objects`.
3. You should see the four policies above listed there.

If you still see `new row violates row-level security policy` after this, double-check:

- The `bucket_id` names in the SQL exactly match your bucket names (`chat-images`, `chat-voice`).
- You are **logged in** to the app (Supabase auth) when you try to upload.

---

## 7. Restart and test the app

1. Make sure backend is running:

   ```bash
   cd backend
   npm run dev
   ```

2. Make sure frontend is running (after setting `.env`):

   ```bash
   cd frontend
   npm run dev
   ```

3. Open the Vite URL (e.g. `http://localhost:5173`) in **two browser windows**.
4. In each window:
   - Sign up or log in with different emails.
5. In one user:
   - Search for the other user’s username and click them to open the chat.
6. Test features:
   - **Text**: type and send.
   - **Image**: click 📎, pick a small image, and send.
   - **Voice note**:
     - Click **Record voice note**.
     - Speak for 2–3 seconds.
     - Click **Stop recording**.
     - You should see an audio bubble with a player; the other user should see it too.

If any of these fail:

- Check the **browser console** for errors (F12 → Console).
- Check the **Network** tab for the failing `storage/v1/object` request and its status code/message.
- Make sure the policies under `storage.objects` include both **insert** and **select** for your buckets.

Once these steps are followed exactly, the `new row violates row-level security policy` and `400` errors for voice notes and images should be resolved.
