import { requireAuthenticatedUserId, supabase } from '@/lib/supabase';
import type { Notification, NotificationType } from '@/types';
import { mapNotificationRow, type NotificationRow } from './mappers';

export interface NotificationFilters {
  isRead?: boolean;
  type?: NotificationType;
  limit?: number;
}

export const notificationsService = {
  async getAll(
    filters?: NotificationFilters
  ): Promise<{ notifications: Notification[] }> {
    const userId = await requireAuthenticatedUserId();
    let query = supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (filters?.isRead !== undefined) {
      query = query.eq('is_read', filters.isRead);
    }
    if (filters?.type) {
      query = query.eq('type', filters.type);
    }
    if (filters?.limit) {
      query = query.limit(filters.limit);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(error.message);
    }

    return {
      notifications: (data as NotificationRow[]).map(mapNotificationRow),
    };
  },

  async getById(id: string): Promise<{ notification: Notification }> {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Notification not found');
    }

    return { notification: mapNotificationRow(data as NotificationRow) };
  },

  async create(
    data: Omit<Notification, 'id' | 'createdAt' | 'userId'> & {
      id?: string;
      userId?: string;
    }
  ): Promise<{ notification: Notification }> {
    const userId = await requireAuthenticatedUserId();
    const { data: created, error } = await supabase
      .from('notifications')
      .insert({
        ...(data.id ? { id: data.id } : {}),
        user_id: userId,
        type: data.type,
        message: data.message,
        medicine_id: data.medicineId ?? null,
        is_read: data.read ?? false,
      })
      .select('*')
      .single();

    if (error || !created) {
      throw new Error(error?.message || 'Failed to create notification');
    }

    return { notification: mapNotificationRow(created as NotificationRow) };
  },

  async markAsRead(id: string): Promise<{ notification: Notification }> {
    const { data, error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id)
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Failed to mark notification as read');
    }

    return { notification: mapNotificationRow(data as NotificationRow) };
  },

  async markAllAsRead(): Promise<{ message: string }> {
    const userId = await requireAuthenticatedUserId();
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('is_read', false);

    if (error) {
      throw new Error(error.message);
    }

    return { message: 'All notifications marked as read' };
  },

  async delete(id: string): Promise<{ message: string }> {
    const { error } = await supabase.from('notifications').delete().eq('id', id);
    if (error) {
      throw new Error(error.message);
    }
    return { message: 'Notification deleted successfully' };
  },
};
