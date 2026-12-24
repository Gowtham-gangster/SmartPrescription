import { isSupabaseConfigured, requireAuthenticatedUserId, supabase } from '@/lib/supabase';
import { loadDemoDb, requireDemoUserId, saveDemoDb } from '@/lib/demo-mode';
import type { Schedule } from '@/types';
import {
  mapScheduleRow,
  mapScheduleToInsert,
  mapScheduleToUpdate,
  type ScheduleRow,
} from './mappers';

export const schedulesService = {
  async getAll(): Promise<{ schedules: Schedule[] }> {
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const db = loadDemoDb();
      const medIds = new Set(db.medicines.filter((m) => m.userId === userId).map((m) => m.id));
      return { schedules: db.schedules.filter((s) => medIds.has(s.medicineId)) };
    }
    const userId = await requireAuthenticatedUserId();
    const { data: meds, error: medsError } = await supabase
      .from('medicines')
      .select('id')
      .eq('user_id', userId);

    if (medsError) {
      throw new Error(medsError.message);
    }

    const medicineIds = meds.map((m) => m.id);
    if (medicineIds.length === 0) {
      return { schedules: [] };
    }

    const { data, error } = await supabase
      .from('schedules')
      .select('*')
      .in('medicine_id', medicineIds)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    return { schedules: (data as ScheduleRow[]).map(mapScheduleRow) };
  },

  async getByMedicineId(medicineId: string): Promise<{ schedules: Schedule[] }> {
    if (!isSupabaseConfigured) {
      return { schedules: loadDemoDb().schedules.filter((s) => s.medicineId === medicineId) };
    }
    const { data, error } = await supabase
      .from('schedules')
      .select('*')
      .eq('medicine_id', medicineId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    return { schedules: (data as ScheduleRow[]).map(mapScheduleRow) };
  },

  async getById(id: string): Promise<{ schedule: Schedule }> {
    if (!isSupabaseConfigured) {
      const sched = loadDemoDb().schedules.find((s) => s.id === id);
      if (!sched) throw new Error('Schedule not found');
      return { schedule: sched };
    }
    const { data, error } = await supabase
      .from('schedules')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Schedule not found');
    }

    return { schedule: mapScheduleRow(data as ScheduleRow) };
  },

  async create(
    data: Omit<Schedule, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ): Promise<{ schedule: Schedule }> {
    if (!isSupabaseConfigured) {
      requireDemoUserId();
      const db = loadDemoDb();
      const schedule: Schedule = { ...data, id: data.id || crypto.randomUUID(), createdAt: new Date().toISOString() };
      db.schedules = [schedule, ...db.schedules];
      saveDemoDb(db);
      return { schedule };
    }
    const payload = mapScheduleToInsert(data);
    const { data: created, error } = await supabase
      .from('schedules')
      .insert(payload)
      .select('*')
      .single();

    if (error || !created) {
      throw new Error(error?.message || 'Failed to create schedule');
    }

    return { schedule: mapScheduleRow(created as ScheduleRow) };
  },

  async update(id: string, data: Partial<Schedule>): Promise<{ schedule: Schedule }> {
    if (!isSupabaseConfigured) {
      requireDemoUserId();
      const db = loadDemoDb();
      const idx = db.schedules.findIndex((s) => s.id === id);
      if (idx === -1) throw new Error('Schedule not found');
      const updated: Schedule = { ...db.schedules[idx], ...data, updatedAt: new Date().toISOString() };
      db.schedules[idx] = updated;
      saveDemoDb(db);
      return { schedule: updated };
    }
    const payload = mapScheduleToUpdate(data);
    const { data: updated, error } = await supabase
      .from('schedules')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();

    if (error || !updated) {
      throw new Error(error?.message || 'Failed to update schedule');
    }

    return { schedule: mapScheduleRow(updated as ScheduleRow) };
  },

  async delete(id: string): Promise<{ message: string }> {
    if (!isSupabaseConfigured) {
      requireDemoUserId();
      const db = loadDemoDb();
      db.schedules = db.schedules.filter((s) => s.id !== id);
      saveDemoDb(db);
      return { message: 'Schedule deleted successfully' };
    }
    const { error } = await supabase.from('schedules').delete().eq('id', id);
    if (error) {
      throw new Error(error.message);
    }
    return { message: 'Schedule deleted successfully' };
  },
};
