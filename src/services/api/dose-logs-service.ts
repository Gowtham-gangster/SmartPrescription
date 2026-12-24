import { isSupabaseConfigured, requireAuthenticatedUserId, supabase } from '@/lib/supabase';
import { loadDemoDb, requireDemoUserId, saveDemoDb } from '@/lib/demo-mode';
import type { DoseLog, DoseStatus } from '@/types';
import {
  mapDoseLogRow,
  mapDoseLogToInsert,
  mapDoseLogToUpdate,
  type DoseLogRow,
} from './mappers';

export interface DoseLogFilters {
  status?: DoseStatus;
  medicineId?: string;
  startDate?: string;
  endDate?: string;
  limit?: number;
}

export const doseLogsService = {
  async getAll(filters?: DoseLogFilters): Promise<{ doseLogs: DoseLog[] }> {
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      let logs = loadDemoDb().doseLogs.filter((l) => l.userId === userId);
      if (filters?.status) logs = logs.filter((l) => l.status === filters.status);
      if (filters?.medicineId) logs = logs.filter((l) => l.medicineId === filters.medicineId);
      if (filters?.startDate) logs = logs.filter((l) => l.scheduledTime >= filters.startDate!);
      if (filters?.endDate) logs = logs.filter((l) => l.scheduledTime <= filters.endDate!);
      logs.sort((a, b) => b.scheduledTime.localeCompare(a.scheduledTime));
      if (filters?.limit) logs = logs.slice(0, filters.limit);
      return { doseLogs: logs };
    }
    const userId = await requireAuthenticatedUserId();
    let query = supabase
      .from('dose_logs')
      .select('*')
      .eq('user_id', userId)
      .order('scheduled_time', { ascending: false });

    if (filters?.status) {
      query = query.eq('status', filters.status);
    }
    if (filters?.medicineId) {
      query = query.eq('medicine_id', filters.medicineId);
    }
    if (filters?.startDate) {
      query = query.gte('scheduled_time', filters.startDate);
    }
    if (filters?.endDate) {
      query = query.lte('scheduled_time', filters.endDate);
    }
    if (filters?.limit) {
      query = query.limit(filters.limit);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(error.message);
    }

    return { doseLogs: (data as DoseLogRow[]).map(mapDoseLogRow) };
  },

  async getById(id: string): Promise<{ doseLog: DoseLog }> {
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const log = loadDemoDb().doseLogs.find((l) => l.id === id && l.userId === userId);
      if (!log) throw new Error('Dose log not found');
      return { doseLog: log };
    }
    const { data, error } = await supabase
      .from('dose_logs')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Dose log not found');
    }

    return { doseLog: mapDoseLogRow(data as DoseLogRow) };
  },

  async create(
    data: Omit<DoseLog, 'id' | 'createdAt' | 'updatedAt' | 'userId'> & {
      id?: string;
      userId?: string;
    }
  ): Promise<{ doseLog: DoseLog }> {
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const db = loadDemoDb();
      const doseLog: DoseLog = {
        ...data,
        id: data.id || crypto.randomUUID(),
        userId,
        createdAt: new Date().toISOString(),
      };
      db.doseLogs = [doseLog, ...db.doseLogs];
      saveDemoDb(db);
      return { doseLog };
    }
    const userId = await requireAuthenticatedUserId();
    const payload = mapDoseLogToInsert({ ...data, userId });

    const { data: created, error } = await supabase
      .from('dose_logs')
      .insert(payload)
      .select('*')
      .single();

    if (error || !created) {
      throw new Error(error?.message || 'Failed to create dose log');
    }

    return { doseLog: mapDoseLogRow(created as DoseLogRow) };
  },

  async update(id: string, data: Partial<DoseLog>): Promise<{ doseLog: DoseLog }> {
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const db = loadDemoDb();
      const idx = db.doseLogs.findIndex((l) => l.id === id && l.userId === userId);
      if (idx === -1) throw new Error('Dose log not found');
      const updated: DoseLog = { ...db.doseLogs[idx], ...data, updatedAt: new Date().toISOString() };
      db.doseLogs[idx] = updated;
      saveDemoDb(db);
      return { doseLog: updated };
    }
    const payload = mapDoseLogToUpdate(data);
    const { data: updated, error } = await supabase
      .from('dose_logs')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();

    if (error || !updated) {
      throw new Error(error?.message || 'Failed to update dose log');
    }

    return { doseLog: mapDoseLogRow(updated as DoseLogRow) };
  },

  async delete(id: string): Promise<{ message: string }> {
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const db = loadDemoDb();
      db.doseLogs = db.doseLogs.filter((l) => !(l.id === id && l.userId === userId));
      saveDemoDb(db);
      return { message: 'Dose log deleted successfully' };
    }
    const { error } = await supabase.from('dose_logs').delete().eq('id', id);
    if (error) {
      throw new Error(error.message);
    }
    return { message: 'Dose log deleted successfully' };
  },
};
