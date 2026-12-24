import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import type { User, UserRole } from '@/types';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import {
  generateDemoInviteCode,
  getDemoSessionUserId,
  loadDemoDb,
  requireDemoUserId,
  saveDemoDb,
  setDemoSessionUserId,
} from '@/lib/demo-mode';
import {
  DEFAULT_NOTIFICATION_SETTINGS,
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
    if (!isSupabaseConfigured) {
      const db = loadDemoDb();
      const email = data.email.trim().toLowerCase();
      if (db.accounts.some((a) => a.email.toLowerCase() === email)) {
        throw new Error('An account with this email already exists in demo mode.');
      }
      const user: User = {
        id: crypto.randomUUID(),
        name: data.name.trim(),
        email,
        role,
        elderlyMode: false,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        caregiverInviteCode: role === 'PATIENT' ? generateDemoInviteCode() : undefined,
        voiceRemindersEnabled: true,
        notificationsEnabled: true,
        notificationSettings: { ...DEFAULT_NOTIFICATION_SETTINGS },
        createdAt: new Date().toISOString(),
      };
      db.accounts.push({ email, password: data.password, user });
      saveDemoDb(db);
      setDemoSessionUserId(user.id);
      return { user, requiresEmailConfirmation: false };
    }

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
    if (!isSupabaseConfigured) {
      const db = loadDemoDb();
      const email = data.email.trim().toLowerCase();
      const account = db.accounts.find(
        (a) => a.email.toLowerCase() === email && a.password === data.password
      );
      if (!account) {
        throw new Error('Invalid email or password');
      }
      setDemoSessionUserId(account.user.id);
      return { user: account.user };
    }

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
    if (!isSupabaseConfigured) {
      setDemoSessionUserId(null);
      return;
    }
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw new Error(error.message);
    }
  },

  async getCurrentUser(): Promise<{ user: User }> {
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const db = loadDemoDb();
      const account = db.accounts.find((a) => a.user.id === userId);
      if (!account) {
        setDemoSessionUserId(null);
        throw new Error('Demo session expired');
      }
      return { user: account.user };
    }
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      throw new Error(error?.message || 'Not authenticated');
    }
    const profile = await fetchProfile(data.user.id);
    return { user: profile };
  },

  async getSession(): Promise<Session | null> {
    if (!isSupabaseConfigured) {
      const userId = getDemoSessionUserId();
      if (!userId) return null;
      const db = loadDemoDb();
      const account = db.accounts.find((a) => a.user.id === userId);
      if (!account) return null;
      return { user: { id: account.user.id, email: account.user.email } } as Session;
    }
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      throw new Error(error.message);
    }
    return data.session;
  },

  async updateProfile(updates: Partial<User>): Promise<{ user: User }> {
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const db = loadDemoDb();
      const idx = db.accounts.findIndex((a) => a.user.id === userId);
      if (idx === -1) throw new Error('Demo user not found');
      const { role: _ignoredRole, ...safeUpdates } = updates;
      void _ignoredRole;
      const updatedUser: User = { ...db.accounts[idx].user, ...safeUpdates };
      db.accounts[idx] = { ...db.accounts[idx], user: updatedUser };
      saveDemoDb(db);
      return { user: updatedUser };
    }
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
    if (!isSupabaseConfigured) {
      throw new Error('Password reset requires Supabase configuration.');
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) {
      throw new Error(error.message);
    }
  },

  async updatePassword(newPassword: string): Promise<void> {
    if (!isSupabaseConfigured) {
      throw new Error('Password update requires Supabase configuration.');
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      throw new Error(error.message);
    }
  },

  onAuthStateChange(
    callback: (event: AuthChangeEvent, session: Session | null) => void
  ) {
    if (!isSupabaseConfigured) {
      return {
        data: {
          subscription: {
            unsubscribe: () => {},
          },
        },
      };
    }
    return supabase.auth.onAuthStateChange(callback);
  },
};
