import { requireAuthenticatedUserId, supabase } from '@/lib/supabase';
import type { DiseaseProfile } from '@/types/chronic-disease';
import {
  mapDiseaseProfileRow,
  mapDiseaseProfileToInsert,
  mapDiseaseProfileToUpdate,
  type DiseaseProfileRow,
} from './mappers';

export const diseaseProfilesService = {
  async getAll(): Promise<{ profiles: DiseaseProfile[] }> {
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
    const { error } = await supabase.from('disease_profiles').delete().eq('id', id);
    if (error) {
      throw new Error(error.message);
    }
    return { message: 'Disease profile deleted successfully' };
  },
};
