import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import type { User, UserRole } from '@/types';
import {
  mapProfileRowToUser,
  mapUserUpdatesToProfileUpdate,
  type ProfileRow,
} from './mappers';

export interface SignupData {
  name: string;
  email: string;
  password: string;
  role?: UserRole;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: User | null;
  requiresEmailConfirmation?: boolean;
}

async function fetchProfile(userId: string): Promise<User> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Failed to load user profile');
  }

  return mapProfileRowToUser(data as ProfileRow);
}

export const authService = {
  async signup(data: SignupData): Promise<AuthResponse> {
    const role: UserRole = data.role ?? 'PATIENT';
    const { data: authData, error } = await supabase.auth.signUp({
      email: data.email.trim(),
      password: data.password,
      options: {
        data: {
          name: data.name.trim(),
          role,
        },
        emailRedirectTo: `${window.location.origin}/dashboard`,
      },
    });

    if (error) {
      throw new Error(error.message);
    }

    if (!authData.user) {
      throw new Error('Signup failed. Please try again.');
    }

    // If email confirmation is enabled, session is null until verified
    if (!authData.session) {
      return { user: null, requiresEmailConfirmation: true };
    }

    const profile = await fetchProfile(authData.user.id);
    return { user: profile, requiresEmailConfirmation: false };
  },

  async login(data: LoginData): Promise<AuthResponse> {
    const { data: authData, error } = await supabase.auth.signInWithPassword({
      email: data.email.trim(),
      password: data.password,
    });

    if (error) {
      throw new Error(error.message);
    }

    if (!authData.user) {
      throw new Error('Invalid email or password');
    }

    const profile = await fetchProfile(authData.user.id);
    return { user: profile };
  },

  async logout(): Promise<void> {
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw new Error(error.message);
    }
  },

  async getCurrentUser(): Promise<{ user: User }> {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      throw new Error(error?.message || 'Not authenticated');
    }
    const profile = await fetchProfile(data.user.id);
    return { user: profile };
  },

  async getSession(): Promise<Session | null> {
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      throw new Error(error.message);
    }
    return data.session;
  },

  async updateProfile(updates: Partial<User>): Promise<{ user: User }> {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) {
      throw new Error('Not authenticated');
    }

    const payload = mapUserUpdatesToProfileUpdate(updates);
    if (Object.keys(payload).length === 0) {
      return { user: await fetchProfile(authData.user.id) };
    }

    const { data, error } = await supabase
      .from('profiles')
      .update(payload)
      .eq('id', authData.user.id)
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Failed to update profile');
    }

    return { user: mapProfileRowToUser(data as ProfileRow) };
  },

  async resetPassword(email: string): Promise<void> {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) {
      throw new Error(error.message);
    }
  },

  async updatePassword(newPassword: string): Promise<void> {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      throw new Error(error.message);
    }
  },

  onAuthStateChange(
    callback: (event: AuthChangeEvent, session: Session | null) => void
  ) {
    return supabase.auth.onAuthStateChange(callback);
  },
};
