import { isSupabaseConfigured, requireAuthenticatedUserId, supabase } from '@/lib/supabase';
import { loadDemoDb, requireDemoUserId, saveDemoDb } from '@/lib/demo-mode';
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
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      let items = loadDemoDb().notifications.filter((n) => n.userId === userId);
      if (filters?.isRead !== undefined) items = items.filter((n) => n.read === filters.isRead);
      if (filters?.type) items = items.filter((n) => n.type === filters.type);
      items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      if (filters?.limit) items = items.slice(0, filters.limit);
      return { notifications: items };
    }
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
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const item = loadDemoDb().notifications.find((n) => n.id === id && n.userId === userId);
      if (!item) throw new Error('Notification not found');
      return { notification: item };
    }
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
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const db = loadDemoDb();
      const notification: Notification = {
        ...data,
        id: data.id || crypto.randomUUID(),
        userId,
        createdAt: new Date().toISOString(),
        read: data.read ?? false,
      };
      db.notifications = [notification, ...db.notifications];
      saveDemoDb(db);
      return { notification };
    }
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
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const db = loadDemoDb();
      const idx = db.notifications.findIndex((n) => n.id === id && n.userId === userId);
      if (idx === -1) throw new Error('Notification not found');
      const updated = { ...db.notifications[idx], read: true };
      db.notifications[idx] = updated;
      saveDemoDb(db);
      return { notification: updated };
    }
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
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const db = loadDemoDb();
      db.notifications = db.notifications.map((n) => (n.userId === userId ? { ...n, read: true } : n));
      saveDemoDb(db);
      return { message: 'All notifications marked as read' };
    }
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
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const db = loadDemoDb();
      db.notifications = db.notifications.filter((n) => !(n.id === id && n.userId === userId));
      saveDemoDb(db);
      return { message: 'Notification deleted successfully' };
    }
    const { error } = await supabase.from('notifications').delete().eq('id', id);
    if (error) {
      throw new Error(error.message);
    }
    return { message: 'Notification deleted successfully' };
  },
};
