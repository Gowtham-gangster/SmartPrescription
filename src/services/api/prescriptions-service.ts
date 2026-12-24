import { isSupabaseConfigured, requireAuthenticatedUserId, supabase } from '@/lib/supabase';
import { loadDemoDb, requireDemoUserId, saveDemoDb } from '@/lib/demo-mode';
import type { Prescription } from '@/types';
import {
  mapPrescriptionRow,
  mapPrescriptionToInsert,
  mapPrescriptionToUpdate,
  type PrescriptionRow,
} from './mappers';

export const PRESCRIPTIONS_BUCKET = 'prescriptions';
export const MAX_PRESCRIPTION_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
export const ALLOWED_PRESCRIPTION_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
] as const;

const SIGNED_URL_EXPIRY_SECONDS = 3600;

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
}

async function createSignedUrl(storagePath: string | null): Promise<string | undefined> {
  if (!storagePath) return undefined;
  const { data, error } = await supabase.storage
    .from(PRESCRIPTIONS_BUCKET)
    .createSignedUrl(storagePath, SIGNED_URL_EXPIRY_SECONDS);
  if (error || !data?.signedUrl) {
    return undefined;
  }
  return data.signedUrl;
}

export const prescriptionsService = {
  async uploadFile(
    file: File,
    prescriptionId: string
  ): Promise<{ storagePath: string; fileMimeType: string; fileSizeBytes: number; signedUrl?: string }> {
    const userId = await requireAuthenticatedUserId();

    if (file.size > MAX_PRESCRIPTION_FILE_BYTES) {
      throw new Error('File is too large. Maximum allowed size is 10 MB.');
    }
    if (
      !ALLOWED_PRESCRIPTION_MIME_TYPES.includes(
        file.type as (typeof ALLOWED_PRESCRIPTION_MIME_TYPES)[number]
      )
    ) {
      throw new Error('Unsupported file type. Please upload a JPG, PNG, WebP image or PDF.');
    }

    const storagePath = `${userId}/${prescriptionId}-${sanitizeFileName(file.name)}`;
    const { error } = await supabase.storage
      .from(PRESCRIPTIONS_BUCKET)
      .upload(storagePath, file, {
        cacheControl: '3600',
        contentType: file.type,
        upsert: false,
      });

    if (error) {
      throw new Error(error.message);
    }

    const signedUrl = await createSignedUrl(storagePath);
    return {
      storagePath,
      fileMimeType: file.type,
      fileSizeBytes: file.size,
      signedUrl,
    };
  },

  async getSignedUrl(storagePath: string): Promise<string | undefined> {
    return createSignedUrl(storagePath);
  },

  async getAll(): Promise<{ prescriptions: Prescription[] }> {
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      return { prescriptions: loadDemoDb().prescriptions.filter((p) => p.userId === userId) };
    }
    const userId = await requireAuthenticatedUserId();
    const { data, error } = await supabase
      .from('prescriptions')
      .select('*')
      .eq('user_id', userId)
      .order('uploaded_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    const rows = data as PrescriptionRow[];
    const prescriptions = await Promise.all(
      rows.map(async (row) => mapPrescriptionRow(row, await createSignedUrl(row.storage_path)))
    );

    return { prescriptions };
  },

  async getById(id: string): Promise<{ prescription: Prescription }> {
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const item = loadDemoDb().prescriptions.find((p) => p.id === id && p.userId === userId);
      if (!item) throw new Error('Prescription not found');
      return { prescription: item };
    }
    const { data, error } = await supabase
      .from('prescriptions')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Prescription not found');
    }

    const row = data as PrescriptionRow;
    const signedUrl = await createSignedUrl(row.storage_path);
    return { prescription: mapPrescriptionRow(row, signedUrl) };
  },

  async create(
    data: Omit<Prescription, 'id' | 'createdAt' | 'updatedAt' | 'signedUrl' | 'userId'> & {
      id?: string;
      userId?: string;
    },
    file?: File
  ): Promise<{ prescription: Prescription }> {
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const db = loadDemoDb();
      const signedUrl = file && file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined;
      const prescription: Prescription = {
        ...data,
        id: data.id || crypto.randomUUID(),
        userId,
        fileMimeType: file?.type ?? data.fileMimeType,
        fileSizeBytes: file?.size ?? data.fileSizeBytes,
        signedUrl,
        createdAt: new Date().toISOString(),
      };
      db.prescriptions = [prescription, ...db.prescriptions];
      saveDemoDb(db);
      return { prescription };
    }
    const userId = await requireAuthenticatedUserId();
    const prescriptionId = data.id || crypto.randomUUID();

    let storagePath = data.storagePath;
    let fileMimeType = data.fileMimeType;
    let fileSizeBytes = data.fileSizeBytes;
    let signedUrl: string | undefined;

    if (file) {
      const uploaded = await this.uploadFile(file, prescriptionId);
      storagePath = uploaded.storagePath;
      fileMimeType = uploaded.fileMimeType;
      fileSizeBytes = uploaded.fileSizeBytes;
      signedUrl = uploaded.signedUrl;
    }

    const payload = mapPrescriptionToInsert({
      ...data,
      id: prescriptionId,
      userId,
      storagePath,
      fileMimeType,
      fileSizeBytes,
    });

    const { data: created, error } = await supabase
      .from('prescriptions')
      .insert(payload)
      .select('*')
      .single();

    if (error || !created) {
      // Clean up uploaded file if DB insert failed
      if (file && storagePath) {
        await supabase.storage.from(PRESCRIPTIONS_BUCKET).remove([storagePath]);
      }
      throw new Error(error?.message || 'Failed to create prescription');
    }

    const row = created as PrescriptionRow;
    return {
      prescription: mapPrescriptionRow(
        row,
        signedUrl ?? (await createSignedUrl(row.storage_path))
      ),
    };
  },

  async update(
    id: string,
    data: Partial<Prescription>
  ): Promise<{ prescription: Prescription }> {
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const db = loadDemoDb();
      const idx = db.prescriptions.findIndex((p) => p.id === id && p.userId === userId);
      if (idx === -1) throw new Error('Prescription not found');
      const updated: Prescription = { ...db.prescriptions[idx], ...data, updatedAt: new Date().toISOString() };
      db.prescriptions[idx] = updated;
      saveDemoDb(db);
      return { prescription: updated };
    }
    const payload = mapPrescriptionToUpdate(data);
    const { data: updated, error } = await supabase
      .from('prescriptions')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();

    if (error || !updated) {
      throw new Error(error?.message || 'Failed to update prescription');
    }

    const row = updated as PrescriptionRow;
    return {
      prescription: mapPrescriptionRow(row, await createSignedUrl(row.storage_path)),
    };
  },

  async delete(id: string): Promise<{ message: string }> {
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const db = loadDemoDb();
      db.prescriptions = db.prescriptions.filter((p) => !(p.id === id && p.userId === userId));
      saveDemoDb(db);
      return { message: 'Prescription deleted successfully' };
    }
    const { data: existing } = await supabase
      .from('prescriptions')
      .select('storage_path')
      .eq('id', id)
      .maybeSingle();

    const { error } = await supabase.from('prescriptions').delete().eq('id', id);
    if (error) {
      throw new Error(error.message);
    }

    if (existing?.storage_path) {
      await supabase.storage.from(PRESCRIPTIONS_BUCKET).remove([existing.storage_path]);
    }

    return { message: 'Prescription deleted successfully' };
  },
};
