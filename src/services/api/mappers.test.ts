import { describe, expect, it } from 'vitest';
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  mapDoseLogRow,
  mapMedicineRow,
  mapMedicineToInsert,
  mapProfileRowToUser,
  mapScheduleRow,
  mapUserUpdatesToProfileUpdate,
  type DoseLogRow,
  type MedicineRow,
  type ProfileRow,
  type ScheduleRow,
} from './mappers';

describe('API snake_case <-> camelCase mappers', () => {
  it('maps profile row to User with defaults', () => {
    const row: ProfileRow = {
      id: 'user-1',
      name: 'Alice',
      email: 'alice@example.com',
      role: 'PATIENT',
      elderly_mode: true,
      timezone: 'UTC',
      caregiver_invite_code: 'AB23CD45',
      voice_reminders_enabled: false,
      notifications_enabled: true,
      notification_settings: DEFAULT_NOTIFICATION_SETTINGS,
      age: 62,
      phone: null,
      address: null,
      emergency_contact: null,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-02T00:00:00Z',
    };

    const user = mapProfileRowToUser(row);
    expect(user.elderlyMode).toBe(true);
    expect(user.caregiverInviteCode).toBe('AB23CD45');
    expect(user.voiceRemindersEnabled).toBe(false);
    expect(user.phone).toBeUndefined();
  });

  it('never includes role in client profile update payload', () => {
    const payload = mapUserUpdatesToProfileUpdate({
      name: 'Bob',
      role: 'CAREGIVER',
      elderlyMode: true,
    });

    expect(payload).toEqual({ name: 'Bob', elderly_mode: true });
    expect('role' in payload).toBe(false);
  });

  it('maps medicine rows and inserts accurately', () => {
    const row: MedicineRow = {
      id: 'med-1',
      user_id: 'user-1',
      name: 'Metformin',
      nickname: 'Sugar pill',
      strength: '500mg',
      form: 'tablet',
      color_tag: 'blue',
      icon_key: null,
      stock_count: 30,
      refill_threshold: 7,
      instructions: 'With food',
      frequency: null,
      start_date: '2026-01-01',
      end_date: null,
      prescribed_by: 'Dr. Smith',
      refills_remaining: 2,
      quantity: 30,
      side_effects: ['nausea'],
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    };

    const med = mapMedicineRow(row);
    expect(med.userId).toBe('user-1');
    expect(med.stockCount).toBe(30);
    expect(med.refillThreshold).toBe(7);

    const insert = mapMedicineToInsert({
      userId: 'user-1',
      name: 'Metformin',
      strength: '500mg',
      form: 'tablet',
      stockCount: 30,
      refillThreshold: 7,
    });
    expect(insert.user_id).toBe('user-1');
    expect(insert.stock_count).toBe(30);
    expect(insert.refill_threshold).toBe(7);
  });

  it('maps schedule and dose log rows cleanly', () => {
    const scheduleRow: ScheduleRow = {
      id: 'sched-1',
      medicine_id: 'med-1',
      frequency_type: 'DAILY',
      times_of_day: ['08:00', '20:00'],
      days_of_week: null,
      interval_days: null,
      interval_hours: null,
      start_date: '2026-01-01',
      end_date: null,
      dosage_amount: 1,
      dosage_unit: 'tablet',
      max_dose_per_day: 2,
      max_dose_per_intake: 1,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    };

    const schedule = mapScheduleRow(scheduleRow);
    expect(schedule.medicineId).toBe('med-1');
    expect(schedule.timesOfDay).toEqual(['08:00', '20:00']);
    expect(schedule.dosageAmount).toBe(1);

    const logRow: DoseLogRow = {
      id: 'log-1',
      user_id: 'user-1',
      medicine_id: 'med-1',
      scheduled_time: '2026-01-01T08:00:00Z',
      taken_time: '2026-01-01T08:05:00Z',
      status: 'TAKEN',
      notes: null,
      created_at: '2026-01-01T08:05:00Z',
      updated_at: '2026-01-01T08:05:00Z',
    };

    const log = mapDoseLogRow(logRow);
    expect(log.userId).toBe('user-1');
    expect(log.medicineId).toBe('med-1');
    expect(log.status).toBe('TAKEN');
  });
});
