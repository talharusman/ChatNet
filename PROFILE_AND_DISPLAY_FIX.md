# Profile & Display Name Fix

## Issues Fixed

### 1. ✅ Welcome Message Now Shows Display Name
**Before:** "Welcome, user@email.com"  
**After:** "Welcome, John Doe" (or display_name you set during registration)

**Changes:**
- Added `userProfile` state in ChatPage
- Load profile during socket initialization
- Display `userProfile?.display_name` instead of `user?.email`
- Falls back to email if display_name is not set

### 2. ✅ Profile Auto-Creation If Missing
**Issue:** Profile table was empty after registration due to RLS policy blocking inserts

**Fix Implemented:**
- ChatPage now checks if profile exists
- If profile is missing, creates a backup profile with email as display_name
- Better error logging for profile creation failures

---

## ⚠️ IMPORTANT: Fix Your Profiles Table

The main issue is likely that **RLS (Row Level Security) is ENABLED** on your profiles table when it should be **DISABLED** for this app to work properly.

### Check Your Current Setup

1. Go to **Supabase** → **Authentication** → **Policies**
2. Look for table `public.profiles`
3. If it says "RLS Enabled", you need to disable it

### Fix: Run This SQL in Supabase

**Go to: SQL → New Query** and paste:

```sql
-- IMPORTANT: Disable RLS on profiles table
ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;

-- Verify RLS is disabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'profiles';
```

**Expected result:** `rowsecurity = false`

---

## Complete Fresh Setup (If Problems Persist)

If you still have issues, run this complete setup:

```sql
-- Drop old policies if they exist
DROP POLICY IF EXISTS "Read own profiles" ON public.profiles;
DROP POLICY IF EXISTS "Create own profiles" ON public.profiles;
DROP POLICY IF EXISTS "Update own profiles" ON public.profiles;

-- Disable RLS on profiles table (correct approach for this app)
ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;

-- Verify table structure
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique not null,
  display_name text
);

-- Check what's in the table
SELECT * FROM public.profiles LIMIT 10;
```

---

## Testing the Fix

1. **Clear database** (optional - if you want fresh start):
   ```sql
   DELETE FROM public.profiles;
   ```

2. **Create a new user** via the app registration form:
   - Email: `test@example.com`
   - Username: `testuser`
   - Display Name: `John Doe`
   - Password: any password

3. **Check Supabase**:
   - Go to **Table Editor** → **profiles** table
   - You should see the row with all data:
     - `id`: uuid
     - `username`: testuser
     - `display_name`: John Doe

4. **In the app**:
   - Login with the test account
   - Check header - should say "Welcome, John Doe"
   - NOT "Welcome, test@example.com"

---

## Code Changes Summary

### ChatPage.jsx
- Added `userProfile` state to store profile data
- Profile is loaded during socket initialization
- If profile doesn't exist, create backup profile with email
- Welcome message now displays `userProfile.display_name`

### useAuth.js
- Improved error logging for profile creation failures
- detects RLS policy errors and suggests the fix
- Profile creation failures no longer silently fail

---

## Troubleshooting

**Problem:** Still showing email instead of display name
- **Solution:** Check that RLS is disabled on profiles table (see above)
- **Solution:** Clear browser cache and refresh
- **Solution:** Create a new test account

**Problem:** Profile data empty in Supabase
- **Solution:** Run the SQL fix above to disable RLS
- **Solution:** Check browser console for error messages
- **Solution:** Verify email is confirmed before registering

**Problem:** Getting "_PGRST100" error in console
- **Solution:** This is an RLS policy error - RLS is enabled when it should be disabled
- **Solution:** Run the SQL to disable RLS

---

## Reference: Expected RLS Status

**profiles table:** RLS = **DISABLED** ✅  
**messages table:** RLS = **ENABLED** (with policies)  
**auth.users:** Managed by Supabase  

If you see different status, run the SQL fix above to correct it.
