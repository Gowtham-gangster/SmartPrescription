import { requireAuthenticatedUserId, supabase } from '@/lib/supabase';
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
    const { error } = await supabase.from('dose_logs').delete().eq('id', id);
    if (error) {
      throw new Error(error.message);
    }
    return { message: 'Dose log deleted successfully' };
  },
};
