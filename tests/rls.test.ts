import { describe, it, expect, beforeAll } from 'vitest';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../src/types/database';

/**
 * Live Supabase RLS Verification Suite
 * Run explicitly with: npm run test:rls
 * Requires VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in environment (.env.local).
 */

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

function makeClient(): SupabaseClient<Database> {
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY before running RLS tests.');
  }
  return createClient<Database>(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

describe('Supabase RLS Policies', () => {
  const clientA = makeClient();
  const clientB = makeClient();
  const clientC = makeClient();

  let userAId = '';
  let userAInviteCode = '';
  let medicineAId = '';
  let scheduleAId = '';
  let doseLogAId = '';
  let userBId = '';

  const runId = Date.now();
  const password = 'TestPassword!123';

  beforeAll(async () => {
    // Sign up Patient A
    const resA = await clientA.auth.signUp({
      email: `rls-patient-a-${runId}@example.com`,
      password,
      options: { data: { name: 'RLS Patient A', role: 'PATIENT' } },
    });
    if (resA.error || !resA.data.user) throw new Error(resA.error?.message || 'Patient A signup failed');
    userAId = resA.data.user.id;

    // Fetch Patient A's invite code
    const profileA = await clientA
      .from('profiles')
      .select('caregiver_invite_code')
      .eq('id', userAId)
      .single();
    if (profileA.error || !profileA.data.caregiver_invite_code) {
      throw new Error('Patient A invite code missing');
    }
    userAInviteCode = profileA.data.caregiver_invite_code;

    // Create medicine, schedule, and dose log for Patient A
    const medRes = await clientA
      .from('medicines')
      .insert({ user_id: userAId, name: 'RLS Med A', strength: '50mg', form: 'tablet', stock_count: 10 })
      .select('id')
      .single();
    if (medRes.error) throw new Error(medRes.error.message);
    medicineAId = medRes.data.id;

    const schedRes = await clientA
      .from('schedules')
      .insert({
        medicine_id: medicineAId,
        frequency_type: 'DAILY',
        times_of_day: ['08:00'],
        start_date: '2026-01-01',
        dosage_amount: 1,
        dosage_unit: 'tablet',
      })
      .select('id')
      .single();
    if (schedRes.error) throw new Error(schedRes.error.message);
    scheduleAId = schedRes.data.id;

    const logRes = await clientA
      .from('dose_logs')
      .insert({
        user_id: userAId,
        medicine_id: medicineAId,
        scheduled_time: new Date().toISOString(),
        status: 'TAKEN',
      })
      .select('id')
      .single();
    if (logRes.error) throw new Error(logRes.error.message);
    doseLogAId = logRes.data.id;

    // Sign up unlinked User B (Patient)
    const resB = await clientB.auth.signUp({
      email: `rls-user-b-${runId}@example.com`,
      password,
      options: { data: { name: 'RLS User B', role: 'PATIENT' } },
    });
    if (resB.error || !resB.data.user) throw new Error(resB.error?.message || 'User B signup failed');
    userBId = resB.data.user.id;

    // Sign up Caregiver C
    const resC = await clientC.auth.signUp({
      email: `rls-caregiver-c-${runId}@example.com`,
      password,
      options: { data: { name: 'RLS Caregiver C', role: 'CAREGIVER' } },
    });
    if (resC.error || !resC.data.user) throw new Error(resC.error?.message || 'Caregiver C signup failed');
  });

  it('prevents User A from changing their own role', async () => {
    const res = await clientA.from('profiles').update({ role: 'CAREGIVER' }).eq('id', userAId);
    expect(res.error).not.toBeNull();
  });

  it('prevents unlinked User B from reading or modifying User A data', async () => {
    const meds = await clientB.from('medicines').select('*').eq('id', medicineAId);
    expect(meds.data).toEqual([]);

    const scheds = await clientB.from('schedules').select('*').eq('id', scheduleAId);
    expect(scheds.data).toEqual([]);

    const logs = await clientB.from('dose_logs').select('*').eq('id', doseLogAId);
    expect(logs.data).toEqual([]);

    const upd = await clientB
      .from('medicines')
      .update({ name: 'Hijacked' })
      .eq('id', medicineAId)
      .select();
    expect(upd.data ?? []).toEqual([]);

    const del = await clientB.from('medicines').delete().eq('id', medicineAId).select();
    expect(del.data ?? []).toEqual([]);

    const forged = await clientB
      .from('dose_logs')
      .insert({
        user_id: userBId,
        medicine_id: medicineAId,
        scheduled_time: new Date().toISOString(),
        status: 'TAKEN',
      });
    expect(forged.error).not.toBeNull();
  });

  it('prevents direct insert into caregiver_links (must use RPC)', async () => {
    const res = await clientC.from('caregiver_links').insert({
      caregiver_id: (await clientC.auth.getUser()).data.user!.id,
      patient_id: userAId,
      patient_name: 'Bypass',
    });
    expect(res.error).not.toBeNull();
  });

  it('links Caregiver C via invite code RPC and grants read-only access only', async () => {
    const linkRes = await clientC.rpc('link_caregiver_by_invite_code', {
      p_invite_code: userAInviteCode,
    });
    expect(linkRes.error).toBeNull();
    expect(linkRes.data?.patient_id).toBe(userAId);

    // Caregiver CAN read patient medicines, schedules, and dose logs
    const meds = await clientC.from('medicines').select('*').eq('id', medicineAId);
    expect(meds.data?.length).toBe(1);

    const scheds = await clientC.from('schedules').select('*').eq('id', scheduleAId);
    expect(scheds.data?.length).toBe(1);

    const logs = await clientC.from('dose_logs').select('*').eq('id', doseLogAId);
    expect(logs.data?.length).toBe(1);

    // Caregiver CANNOT write patient data
    const updMed = await clientC
      .from('medicines')
      .update({ name: 'Caregiver Edit' })
      .eq('id', medicineAId)
      .select();
    expect(updMed.data ?? []).toEqual([]);

    const insSched = await clientC.from('schedules').insert({
      medicine_id: medicineAId,
      frequency_type: 'DAILY',
      times_of_day: ['12:00'],
      start_date: '2026-01-01',
      dosage_amount: 1,
      dosage_unit: 'tablet',
    });
    expect(insSched.error).not.toBeNull();

    const delLog = await clientC.from('dose_logs').delete().eq('id', doseLogAId).select();
    expect(delLog.data ?? []).toEqual([]);
  });

  it('blocks User B from reading User A private storage objects', async () => {
    const blob = new Blob(['test-prescription'], { type: 'image/png' });
    const path = `${userAId}/rls-test-${runId}.png`;
    const up = await clientA.storage.from('prescriptions').upload(path, blob);
    expect(up.error).toBeNull();

    const dlB = await clientB.storage.from('prescriptions').download(path);
    expect(dlB.error).not.toBeNull();

    await clientA.storage.from('prescriptions').remove([path]);
  });
});
