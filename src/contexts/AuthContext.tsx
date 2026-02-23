/**
 * AuthContext — single shared auth subscription for the whole app.
 * Wrap the root with <AuthProvider> so every useAuth() call reads from
 * one Supabase listener instead of creating one per component instance.
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../config/supabase';
import type { User, Session } from '@supabase/supabase-js';

export interface AuthState {
  user: User | null;
  session: Session | null;
  loading: boolean;
  error: string | null;
}

interface AuthContextValue extends AuthState {
  signOut: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<{ success: boolean; user?: User | null; error?: string }>;
  signUp: (email: string, password: string, fullName?: string) => Promise<{ success: boolean; user?: User | null; error?: string }>;
  resetPassword: (email: string) => Promise<{ success: boolean; error?: string }>;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    session: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (error) {
        console.error('❌ Session fetch error:', error);
        setState({ user: null, session: null, loading: false, error: error.message });
        return;
      }
      console.log('✅ Session loaded:', session?.user?.email || 'No session');
      setState({ user: session?.user ?? null, session, loading: false, error: null });
    });

    // Single shared auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      console.log('🔐 Auth state changed:', event, session?.user?.email);
      setState({ user: session?.user ?? null, session, loading: false, error: null });

      if (event === 'SIGNED_IN') console.log('✅ User signed in:', session?.user?.email);
      else if (event === 'SIGNED_OUT') console.log('👋 User signed out');
      else if (event === 'TOKEN_REFRESHED') console.log('🔄 Token refreshed');
      else if (event === 'USER_UPDATED') console.log('👤 User updated');
    });

    return () => subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      console.log('✅ Sign out successful');
    } catch (error: any) {
      console.error('❌ Sign out error:', error);
      setState(prev => ({ ...prev, error: error.message }));
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      console.log('✅ Sign in successful:', data.user?.email);
      return { success: true, user: data.user };
    } catch (error: any) {
      console.error('❌ Sign in error:', error);
      setState(prev => ({ ...prev, error: error.message, loading: false }));
      return { success: false, error: error.message };
    }
  };

  const signUp = async (email: string, password: string, fullName?: string) => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } },
      });
      if (error) throw error;
      console.log('✅ Sign up successful:', data.user?.email);
      return { success: true, user: data.user };
    } catch (error: any) {
      console.error('❌ Sign up error:', error);
      setState(prev => ({ ...prev, error: error.message, loading: false }));
      return { success: false, error: error.message };
    }
  };

  const resetPassword = async (email: string) => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      console.log('✅ Password reset email sent to:', email);
      setState(prev => ({ ...prev, loading: false }));
      return { success: true };
    } catch (error: any) {
      console.error('❌ Password reset error:', error);
      setState(prev => ({ ...prev, error: error.message, loading: false }));
      return { success: false, error: error.message };
    }
  };

  return (
    <AuthContext.Provider value={{ ...state, signOut, signIn, signUp, resetPassword, isAuthenticated: !!state.user }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuthContext must be used within <AuthProvider>');
  return ctx;
}
