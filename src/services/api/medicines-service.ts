import { requireAuthenticatedUserId, supabase } from '@/lib/supabase';
import type { Medicine } from '@/types';
import {
  mapMedicineRow,
  mapMedicineToInsert,
  mapMedicineToUpdate,
  type MedicineRow,
} from './mappers';

export const medicinesService = {
  async getAll(): Promise<{ medicines: Medicine[] }> {
    const userId = await requireAuthenticatedUserId();
    const { data, error } = await supabase
      .from('medicines')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    return {
      medicines: (data as MedicineRow[]).map(mapMedicineRow),
    };
  },

  async getById(id: string): Promise<{ medicine: Medicine }> {
    const { data, error } = await supabase
      .from('medicines')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Medicine not found');
    }

    return { medicine: mapMedicineRow(data as MedicineRow) };
  },

  async create(
    data: Omit<Medicine, 'createdAt' | 'updatedAt' | 'userId'> & {
      id?: string;
      userId?: string;
    }
  ): Promise<{ medicine: Medicine }> {
    const userId = await requireAuthenticatedUserId();
    const payload = mapMedicineToInsert({ ...data, userId });

    const { data: created, error } = await supabase
      .from('medicines')
      .insert(payload)
      .select('*')
      .single();

    if (error || !created) {
      throw new Error(error?.message || 'Failed to create medicine');
    }

    return { medicine: mapMedicineRow(created as MedicineRow) };
  },

  async update(id: string, data: Partial<Medicine>): Promise<{ medicine: Medicine }> {
    const payload = mapMedicineToUpdate(data);
    const { data: updated, error } = await supabase
      .from('medicines')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();

    if (error || !updated) {
      throw new Error(error?.message || 'Failed to update medicine');
    }

    return { medicine: mapMedicineRow(updated as MedicineRow) };
  },

  async delete(id: string): Promise<{ message: string }> {
    const { error } = await supabase.from('medicines').delete().eq('id', id);
    if (error) {
      throw new Error(error.message);
    }
    return { message: 'Medicine deleted successfully' };
  },
};
