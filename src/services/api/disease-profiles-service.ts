import { isSupabaseConfigured, requireAuthenticatedUserId, supabase } from '@/lib/supabase';
import { loadDemoDb, requireDemoUserId, saveDemoDb } from '@/lib/demo-mode';
import type { DiseaseProfile } from '@/types/chronic-disease';
import {
  mapDiseaseProfileRow,
  mapDiseaseProfileToInsert,
  mapDiseaseProfileToUpdate,
  type DiseaseProfileRow,
} from './mappers';

export const diseaseProfilesService = {
  async getAll(): Promise<{ profiles: DiseaseProfile[] }> {
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      return { profiles: loadDemoDb().diseaseProfiles.filter((p) => p.userId === userId) };
    }
    const userId = await requireAuthenticatedUserId();
    const { data, error } = await supabase
      .from('disease_profiles')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    return { profiles: (data as DiseaseProfileRow[]).map(mapDiseaseProfileRow) };
  },

  async getById(id: string): Promise<{ profile: DiseaseProfile }> {
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const profile = loadDemoDb().diseaseProfiles.find((p) => p.id === id && p.userId === userId);
      if (!profile) throw new Error('Disease profile not found');
      return { profile };
    }
    const { data, error } = await supabase
      .from('disease_profiles')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Disease profile not found');
    }

    return { profile: mapDiseaseProfileRow(data as DiseaseProfileRow) };
  },

  async create(
    data: Omit<DiseaseProfile, 'id' | 'createdAt' | 'updatedAt' | 'userId'> & {
      id?: string;
      userId?: string;
    }
  ): Promise<{ profile: DiseaseProfile }> {
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const now = new Date().toISOString();
      const db = loadDemoDb();
      const profile: DiseaseProfile = { ...data, id: data.id || crypto.randomUUID(), userId, createdAt: now, updatedAt: now };
      db.diseaseProfiles = [profile, ...db.diseaseProfiles];
      saveDemoDb(db);
      return { profile };
    }
    const userId = await requireAuthenticatedUserId();
    const payload = mapDiseaseProfileToInsert({ ...data, userId });

    const { data: created, error } = await supabase
      .from('disease_profiles')
      .insert(payload)
      .select('*')
      .single();

    if (error || !created) {
      throw new Error(error?.message || 'Failed to create disease profile');
    }

    return { profile: mapDiseaseProfileRow(created as DiseaseProfileRow) };
  },

  async update(
    id: string,
    data: Partial<DiseaseProfile>
  ): Promise<{ profile: DiseaseProfile }> {
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const db = loadDemoDb();
      const idx = db.diseaseProfiles.findIndex((p) => p.id === id && p.userId === userId);
      if (idx === -1) throw new Error('Disease profile not found');
      const updated: DiseaseProfile = { ...db.diseaseProfiles[idx], ...data, updatedAt: new Date().toISOString() };
      db.diseaseProfiles[idx] = updated;
      saveDemoDb(db);
      return { profile: updated };
    }
    const payload = mapDiseaseProfileToUpdate(data);
    const { data: updated, error } = await supabase
      .from('disease_profiles')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();

    if (error || !updated) {
      throw new Error(error?.message || 'Failed to update disease profile');
    }

    return { profile: mapDiseaseProfileRow(updated as DiseaseProfileRow) };
  },

  async delete(id: string): Promise<{ message: string }> {
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const db = loadDemoDb();
      db.diseaseProfiles = db.diseaseProfiles.filter((p) => !(p.id === id && p.userId === userId));
      saveDemoDb(db);
      return { message: 'Disease profile deleted successfully' };
    }
    const { error } = await supabase.from('disease_profiles').delete().eq('id', id);
    if (error) {
      throw new Error(error.message);
    }
    return { message: 'Disease profile deleted successfully' };
  },
};
