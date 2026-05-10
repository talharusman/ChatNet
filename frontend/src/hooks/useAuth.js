import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

/**
 * useAuth hook: manages Supabase authentication session state.
 * Automatically redirects based on session availability.
 */
export function useAuth() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Check current session on mount
    supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (error) {
        setError(error.message);
      } else {
        setSession(session);
      }
      setLoading(false);
    });

    // Listen for auth state changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setLoading(false);
    });

    return () => {
      subscription?.unsubscribe();
    };
  }, []);

  const signUp = async (email, password, username, displayName) => {
    setError(null);
    try {
      // Step 1: Sign up with Supabase Auth
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
      });

      if (signUpError) {
        throw signUpError;
      }

      const userId = data.user?.id;
      if (!userId) {
        throw new Error('User creation failed: no ID returned');
      }

      // Step 2: Create profile row in profiles table
      const { error: profileError } = await supabase
        .from('profiles')
        .insert({
          id: userId,
          username: username || email.split('@')[0],
          display_name: displayName || email,
        });

      if (profileError) {
        console.error('Profile creation error details:', {
          code: profileError.code,
          message: profileError.message,
          details: profileError.details,
        });
        
        // If it's an RLS policy error, provide helpful message
        if (profileError.message?.includes('row level security') || profileError.code === 'PGRST100') {
          console.warn('RLS policy prevented profile creation. Check Supabase profiles table RLS settings.');
          setError('Profile creation issue: Check if RLS is enabled on profiles table. It should be DISABLED per setup guide.');
        } else {
          console.warn('Profile creation failed but signup succeeded. You may not see your display name until next login.');
        }
      }

      return { success: true, user: data.user };
    } catch (err) {
      const message = err?.message || 'Sign-up failed';
      setError(message);
      return { success: false, error: message };
    }
  };

  const signIn = async (email, password) => {
    setError(null);
    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        throw signInError;
      }

      return { success: true, user: data.user };
    } catch (err) {
      const message = err?.message || 'Sign-in failed';
      setError(message);
      return {
        success: false,
        error: message,
        needsEmailConfirmation: /email\s+not\s+confirmed/i.test(message),
      };
    }
  };

  const resendConfirmationEmail = async (email) => {
    setError(null);
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: 'signup',
        email,
        options: {
          emailRedirectTo: window.location.origin,
        },
      });

      if (resendError) {
        throw resendError;
      }

      return { success: true };
    } catch (err) {
      const message = err?.message || 'Failed to resend confirmation email';
      setError(message);
      return { success: false, error: message };
    }
  };

  const signOut = async () => {
    setError(null);
    try {
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) {
        throw signOutError;
      }
      return { success: true };
    } catch (err) {
      const message = err?.message || 'Sign-out failed';
      setError(message);
      return { success: false, error: message };
    }
  };

  const getProfile = async (userId) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        throw error;
      }

      return data;
    } catch (err) {
      console.error('Error fetching profile:', err);
      return null;
    }
  };

  return {
    session,
    loading,
    error,
    user: session?.user || null,
    signUp,
    signIn,
    resendConfirmationEmail,
    signOut,
    getProfile,
  };
}
