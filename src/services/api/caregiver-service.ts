import { isSupabaseConfigured, requireAuthenticatedUserId, supabase } from '@/lib/supabase';
import { loadDemoDb, requireDemoUserId, saveDemoDb } from '@/lib/demo-mode';
import type { CaregiverLink, DoseLog, Medicine, Schedule } from '@/types';
import {
  mapCaregiverLinkRow,
  mapDoseLogRow,
  mapMedicineRow,
  mapScheduleRow,
  type CaregiverLinkRow,
  type DoseLogRow,
  type MedicineRow,
  type ScheduleRow,
} from './mappers';

export interface PatientSnapshot {
  patientId: string;
  medicines: Medicine[];
  schedules: Schedule[];
  doseLogs: DoseLog[];
}

export const caregiverService = {
  async getAll(): Promise<{
    caregiverLinks: CaregiverLink[];
    patientLinks: CaregiverLink[];
  }> {
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const db = loadDemoDb();
      return {
        caregiverLinks: db.caregiverLinks.filter((l) => l.caregiverId === userId),
        patientLinks: db.caregiverLinks.filter((l) => l.patientId === userId),
      };
    }
    const userId = await requireAuthenticatedUserId();
    const [asCaregiverRes, asPatientRes] = await Promise.all([
      supabase
        .from('caregiver_links')
        .select('*')
        .eq('caregiver_id', userId)
        .order('created_at', { ascending: false }),
      supabase
        .from('caregiver_links')
        .select('*')
        .eq('patient_id', userId)
        .order('created_at', { ascending: false }),
    ]);

    if (asCaregiverRes.error) {
      throw new Error(asCaregiverRes.error.message);
    }
    if (asPatientRes.error) {
      throw new Error(asPatientRes.error.message);
    }

    return {
      caregiverLinks: (asCaregiverRes.data as CaregiverLinkRow[]).map(mapCaregiverLinkRow),
      patientLinks: (asPatientRes.data as CaregiverLinkRow[]).map(mapCaregiverLinkRow),
    };
  },

  async getById(id: string): Promise<{ link: CaregiverLink }> {
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const link = loadDemoDb().caregiverLinks.find(
        (l) => l.id === id && (l.caregiverId === userId || l.patientId === userId)
      );
      if (!link) throw new Error('Caregiver link not found');
      return { link };
    }
    const { data, error } = await supabase
      .from('caregiver_links')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Caregiver link not found');
    }

    return { link: mapCaregiverLinkRow(data as CaregiverLinkRow) };
  },

  async linkByInviteCode(inviteCode: string): Promise<{ link: CaregiverLink }> {
    const normalized = inviteCode.trim().toUpperCase();
    if (!isSupabaseConfigured) {
      const callerId = requireDemoUserId();
      const db = loadDemoDb();
      const caller = db.accounts.find((a) => a.user.id === callerId)?.user;
      const patient = db.accounts.find(
        (a) => a.user.role === 'PATIENT' && a.user.caregiverInviteCode === normalized
      )?.user;
      if (!caller) throw new Error('Caller account not found');
      if (!patient) throw new Error('No patient found for that invite code. Try DEMO2026.');
      if (patient.id === callerId) throw new Error('You cannot link yourself as a caregiver.');
      if (db.caregiverLinks.some((l) => l.caregiverId === callerId && l.patientId === patient.id)) {
        throw new Error('You are already linked to this patient.');
      }
      const link: CaregiverLink = {
        id: crypto.randomUUID(),
        caregiverId: callerId,
        patientId: patient.id,
        patientName: patient.name,
        caregiverName: caller.name,
        createdAt: new Date().toISOString(),
      };
      db.caregiverLinks = [link, ...db.caregiverLinks];
      saveDemoDb(db);
      return { link };
    }
    const { data, error } = await supabase.rpc('link_caregiver_by_invite_code', {
      p_invite_code: normalized,
    });

    if (error || !data) {
      throw new Error(error?.message || 'Failed to link patient with invite code');
    }

    return { link: mapCaregiverLinkRow(data as CaregiverLinkRow) };
  },

  async getPatientSnapshot(patientId: string): Promise<PatientSnapshot> {
    if (!isSupabaseConfigured) {
      const callerId = requireDemoUserId();
      const db = loadDemoDb();
      const linked = db.caregiverLinks.some(
        (l) => l.caregiverId === callerId && l.patientId === patientId
      );
      if (!linked) throw new Error('Not authorized to view this patient.');
      const medicines = db.medicines.filter((m) => m.userId === patientId);
      const medIds = new Set(medicines.map((m) => m.id));
      return {
        patientId,
        medicines,
        schedules: db.schedules.filter((s) => medIds.has(s.medicineId)),
        doseLogs: db.doseLogs.filter((l) => l.userId === patientId),
      };
    }
    // RLS ensures caregivers can only SELECT rows of linked patients
    const [medsRes, logsRes] = await Promise.all([
      supabase
        .from('medicines')
        .select('*')
        .eq('user_id', patientId)
        .order('created_at', { ascending: false }),
      supabase
        .from('dose_logs')
        .select('*')
        .eq('user_id', patientId)
        .order('scheduled_time', { ascending: false }),
    ]);

    if (medsRes.error) {
      throw new Error(medsRes.error.message);
    }
    if (logsRes.error) {
      throw new Error(logsRes.error.message);
    }

    const medicines = (medsRes.data as MedicineRow[]).map(mapMedicineRow);
    const medicineIds = medicines.map((m) => m.id);

    let schedules: Schedule[] = [];
    if (medicineIds.length > 0) {
      const schedRes = await supabase
        .from('schedules')
        .select('*')
        .in('medicine_id', medicineIds)
        .order('created_at', { ascending: false });

      if (schedRes.error) {
        throw new Error(schedRes.error.message);
      }
      schedules = (schedRes.data as ScheduleRow[]).map(mapScheduleRow);
    }

    return {
      patientId,
      medicines,
      schedules,
      doseLogs: (logsRes.data as DoseLogRow[]).map(mapDoseLogRow),
    };
  },

  async delete(id: string): Promise<{ message: string }> {
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const db = loadDemoDb();
      db.caregiverLinks = db.caregiverLinks.filter(
        (l) => !(l.id === id && (l.caregiverId === userId || l.patientId === userId))
      );
      saveDemoDb(db);
      return { message: 'Caregiver link deleted successfully' };
    }
    const { error } = await supabase.from('caregiver_links').delete().eq('id', id);
    if (error) {
      throw new Error(error.message);
    }
    return { message: 'Caregiver link deleted successfully' };
  },
};
