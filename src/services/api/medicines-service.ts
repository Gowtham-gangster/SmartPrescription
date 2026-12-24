import { isSupabaseConfigured, requireAuthenticatedUserId, supabase } from '@/lib/supabase';
import { loadDemoDb, requireDemoUserId, saveDemoDb } from '@/lib/demo-mode';
import type { Medicine } from '@/types';
import {
  mapMedicineRow,
  mapMedicineToInsert,
  mapMedicineToUpdate,
  type MedicineRow,
} from './mappers';

export const medicinesService = {
  async getAll(): Promise<{ medicines: Medicine[] }> {
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const db = loadDemoDb();
      return { medicines: db.medicines.filter((m) => m.userId === userId) };
    }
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
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const med = loadDemoDb().medicines.find((m) => m.id === id && m.userId === userId);
      if (!med) throw new Error('Medicine not found');
      return { medicine: med };
    }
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
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const db = loadDemoDb();
      const medicine: Medicine = {
        ...data,
        id: data.id || crypto.randomUUID(),
        userId,
        createdAt: new Date().toISOString(),
      };
      db.medicines = [medicine, ...db.medicines];
      saveDemoDb(db);
      return { medicine };
    }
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
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const db = loadDemoDb();
      const idx = db.medicines.findIndex((m) => m.id === id && m.userId === userId);
      if (idx === -1) throw new Error('Medicine not found');
      const updated: Medicine = { ...db.medicines[idx], ...data, updatedAt: new Date().toISOString() };
      db.medicines[idx] = updated;
      saveDemoDb(db);
      return { medicine: updated };
    }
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
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const db = loadDemoDb();
      db.medicines = db.medicines.filter((m) => !(m.id === id && m.userId === userId));
      db.schedules = db.schedules.filter((s) => s.medicineId !== id);
      db.doseLogs = db.doseLogs.filter((l) => l.medicineId !== id);
      saveDemoDb(db);
      return { message: 'Medicine deleted successfully' };
    }
    const { error } = await supabase.from('medicines').delete().eq('id', id);
    if (error) {
      throw new Error(error.message);
    }
    return { message: 'Medicine deleted successfully' };
  },
};
