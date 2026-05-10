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
          username,
          display_name: displayName,
        });

      if (profileError) {
        console.error('Profile creation error (non-fatal):', profileError);
        // We still consider signup successful even if profile insert fails
        // Client can retry profile creation in next step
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
