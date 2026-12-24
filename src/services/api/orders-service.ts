import { isSupabaseConfigured, requireAuthenticatedUserId, supabase } from '@/lib/supabase';
import { loadDemoDb, requireDemoUserId, saveDemoDb } from '@/lib/demo-mode';
import type { Order } from '@/types';
import {
  mapOrderRow,
  mapOrderToInsert,
  mapOrderToUpdate,
  type OrderRow,
} from './mappers';

export const ordersService = {
  async getAll(): Promise<{ orders: Order[] }> {
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      return { orders: loadDemoDb().orders.filter((o) => o.userId === userId) };
    }
    const userId = await requireAuthenticatedUserId();
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    return { orders: (data as OrderRow[]).map(mapOrderRow) };
  },

  async getById(id: string): Promise<{ order: Order }> {
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const order = loadDemoDb().orders.find((o) => o.id === id && o.userId === userId);
      if (!order) throw new Error('Order not found');
      return { order };
    }
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Order not found');
    }

    return { order: mapOrderRow(data as OrderRow) };
  },

  async create(
    data: Omit<Order, 'id' | 'createdAt' | 'updatedAt' | 'userId'> & {
      id?: string;
      userId?: string;
    }
  ): Promise<{ order: Order }> {
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const now = new Date().toISOString();
      const db = loadDemoDb();
      const order: Order = { ...data, id: data.id || crypto.randomUUID(), userId, createdAt: now, updatedAt: now };
      db.orders = [order, ...db.orders];
      saveDemoDb(db);
      return { order };
    }
    const userId = await requireAuthenticatedUserId();
    const payload = mapOrderToInsert({ ...data, userId });

    const { data: created, error } = await supabase
      .from('orders')
      .insert(payload)
      .select('*')
      .single();

    if (error || !created) {
      throw new Error(error?.message || 'Failed to create order');
    }

    return { order: mapOrderRow(created as OrderRow) };
  },

  async update(id: string, data: Partial<Order>): Promise<{ order: Order }> {
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const db = loadDemoDb();
      const idx = db.orders.findIndex((o) => o.id === id && o.userId === userId);
      if (idx === -1) throw new Error('Order not found');
      const updated: Order = { ...db.orders[idx], ...data, updatedAt: new Date().toISOString() };
      db.orders[idx] = updated;
      saveDemoDb(db);
      return { order: updated };
    }
    const payload = mapOrderToUpdate(data);
    const { data: updated, error } = await supabase
      .from('orders')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();

    if (error || !updated) {
      throw new Error(error?.message || 'Failed to update order');
    }

    return { order: mapOrderRow(updated as OrderRow) };
  },

  async delete(id: string): Promise<{ message: string }> {
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const db = loadDemoDb();
      db.orders = db.orders.filter((o) => !(o.id === id && o.userId === userId));
      saveDemoDb(db);
      return { message: 'Order deleted successfully' };
    }
    const { error } = await supabase.from('orders').delete().eq('id', id);
    if (error) {
      throw new Error(error.message);
    }
    return { message: 'Order deleted successfully' };
  },
};
