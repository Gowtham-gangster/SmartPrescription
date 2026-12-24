import type {
  CaregiverLink,
  DoseLog,
  Medicine,
  Notification,
  NotificationSettings,
  Order,
  Prescription,
  Schedule,
  User,
} from '@/types';
import type { Appointment } from '@/types/appointment';
import type { DiseaseProfile } from '@/types/chronic-disease';
import type { Database } from '@/types/database';

export type ProfileRow = Database['public']['Tables']['profiles']['Row'];
export type ProfileUpdate = Database['public']['Tables']['profiles']['Update'];
export type MedicineRow = Database['public']['Tables']['medicines']['Row'];
export type MedicineInsert = Database['public']['Tables']['medicines']['Insert'];
export type MedicineUpdate = Database['public']['Tables']['medicines']['Update'];
export type ScheduleRow = Database['public']['Tables']['schedules']['Row'];
export type ScheduleInsert = Database['public']['Tables']['schedules']['Insert'];
export type ScheduleUpdate = Database['public']['Tables']['schedules']['Update'];
export type DoseLogRow = Database['public']['Tables']['dose_logs']['Row'];
export type DoseLogInsert = Database['public']['Tables']['dose_logs']['Insert'];
export type DoseLogUpdate = Database['public']['Tables']['dose_logs']['Update'];
export type DiseaseProfileRow = Database['public']['Tables']['disease_profiles']['Row'];
export type DiseaseProfileInsert = Database['public']['Tables']['disease_profiles']['Insert'];
export type DiseaseProfileUpdate = Database['public']['Tables']['disease_profiles']['Update'];
export type PrescriptionRow = Database['public']['Tables']['prescriptions']['Row'];
export type PrescriptionInsert = Database['public']['Tables']['prescriptions']['Insert'];
export type PrescriptionUpdate = Database['public']['Tables']['prescriptions']['Update'];
export type NotificationRow = Database['public']['Tables']['notifications']['Row'];
export type NotificationInsert = Database['public']['Tables']['notifications']['Insert'];
export type CaregiverLinkRow = Database['public']['Tables']['caregiver_links']['Row'];
export type OrderRow = Database['public']['Tables']['orders']['Row'];
export type OrderInsert = Database['public']['Tables']['orders']['Insert'];
export type OrderUpdate = Database['public']['Tables']['orders']['Update'];
export type AppointmentRow = Database['public']['Tables']['appointments']['Row'];
export type AppointmentInsert = Database['public']['Tables']['appointments']['Insert'];
export type AppointmentUpdate = Database['public']['Tables']['appointments']['Update'];

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  doseReminders: true,
  missedDoseAlerts: true,
  refillWarnings: true,
  orderNotifications: true,
  emailEnabled: false,
};

export function normalizeNotificationSettings(
  raw?: Partial<NotificationSettings> | null
): NotificationSettings {
  return {
    doseReminders: raw?.doseReminders ?? DEFAULT_NOTIFICATION_SETTINGS.doseReminders,
    missedDoseAlerts: raw?.missedDoseAlerts ?? DEFAULT_NOTIFICATION_SETTINGS.missedDoseAlerts,
    refillWarnings: raw?.refillWarnings ?? DEFAULT_NOTIFICATION_SETTINGS.refillWarnings,
    orderNotifications: raw?.orderNotifications ?? DEFAULT_NOTIFICATION_SETTINGS.orderNotifications,
    emailEnabled: raw?.emailEnabled ?? DEFAULT_NOTIFICATION_SETTINGS.emailEnabled,
  };
}

export function mapProfileRowToUser(row: ProfileRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    elderlyMode: row.elderly_mode,
    timezone: row.timezone,
    caregiverInviteCode: row.caregiver_invite_code ?? undefined,
    voiceRemindersEnabled: row.voice_reminders_enabled,
    notificationsEnabled: row.notifications_enabled,
    notificationSettings: normalizeNotificationSettings(row.notification_settings),
    age: row.age ?? undefined,
    phone: row.phone ?? undefined,
    address: row.address ?? undefined,
    emergencyContact: row.emergency_contact ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapUserUpdatesToProfileUpdate(updates: Partial<User>): ProfileUpdate {
  const payload: ProfileUpdate = {};
  if (updates.name !== undefined) payload.name = updates.name;
  if (updates.elderlyMode !== undefined) payload.elderly_mode = updates.elderlyMode;
  if (updates.timezone !== undefined) payload.timezone = updates.timezone;
  if (updates.voiceRemindersEnabled !== undefined) {
    payload.voice_reminders_enabled = updates.voiceRemindersEnabled;
  }
  if (updates.notificationsEnabled !== undefined) {
    payload.notifications_enabled = updates.notificationsEnabled;
  }
  if (updates.notificationSettings !== undefined) {
    payload.notification_settings = normalizeNotificationSettings(updates.notificationSettings);
  }
  if (updates.age !== undefined) payload.age = updates.age;
  if (updates.phone !== undefined) payload.phone = updates.phone;
  if (updates.address !== undefined) payload.address = updates.address;
  if (updates.emergencyContact !== undefined) {
    payload.emergency_contact = updates.emergencyContact;
  }
  // Never include `role` in client updates (also enforced by DB trigger)
  return payload;
}

export function mapMedicineRow(row: MedicineRow): Medicine {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    nickname: row.nickname ?? undefined,
    strength: row.strength,
    form: row.form,
    colorTag: row.color_tag ?? undefined,
    iconKey: row.icon_key ?? undefined,
    stockCount: row.stock_count,
    refillThreshold: row.refill_threshold,
    instructions: row.instructions ?? undefined,
    frequency: row.frequency ?? undefined,
    startDate: row.start_date ?? undefined,
    endDate: row.end_date ?? undefined,
    prescribedBy: row.prescribed_by ?? undefined,
    refillsRemaining: row.refills_remaining ?? undefined,
    quantity: row.quantity ?? undefined,
    sideEffects: row.side_effects ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapMedicineToInsert(
  medicine: Omit<Medicine, 'createdAt' | 'updatedAt' | 'id' | 'userId'> & {
    id?: string;
    userId: string;
  }
): MedicineInsert {
  return {
    ...(medicine.id ? { id: medicine.id } : {}),
    user_id: medicine.userId,
    name: medicine.name,
    nickname: medicine.nickname ?? null,
    strength: medicine.strength,
    form: medicine.form,
    color_tag: medicine.colorTag ?? null,
    icon_key: medicine.iconKey ?? null,
    stock_count: medicine.stockCount ?? 0,
    refill_threshold: medicine.refillThreshold ?? 10,
    instructions: medicine.instructions ?? null,
    frequency: medicine.frequency ?? null,
    start_date: medicine.startDate ? medicine.startDate.split('T')[0] : null,
    end_date: medicine.endDate ? medicine.endDate.split('T')[0] : null,
    prescribed_by: medicine.prescribedBy ?? null,
    refills_remaining: medicine.refillsRemaining ?? null,
    quantity: medicine.quantity ?? null,
    side_effects: medicine.sideEffects ?? null,
  };
}

export function mapMedicineToUpdate(updates: Partial<Medicine>): MedicineUpdate {
  const payload: MedicineUpdate = {};
  if (updates.name !== undefined) payload.name = updates.name;
  if (updates.nickname !== undefined) payload.nickname = updates.nickname ?? null;
  if (updates.strength !== undefined) payload.strength = updates.strength;
  if (updates.form !== undefined) payload.form = updates.form;
  if (updates.colorTag !== undefined) payload.color_tag = updates.colorTag ?? null;
  if (updates.iconKey !== undefined) payload.icon_key = updates.iconKey ?? null;
  if (updates.stockCount !== undefined) payload.stock_count = Math.max(0, updates.stockCount);
  if (updates.refillThreshold !== undefined) {
    payload.refill_threshold = Math.max(0, updates.refillThreshold);
  }
  if (updates.instructions !== undefined) payload.instructions = updates.instructions ?? null;
  if (updates.frequency !== undefined) payload.frequency = updates.frequency ?? null;
  if (updates.startDate !== undefined) {
    payload.start_date = updates.startDate ? updates.startDate.split('T')[0] : null;
  }
  if (updates.endDate !== undefined) {
    payload.end_date = updates.endDate ? updates.endDate.split('T')[0] : null;
  }
  if (updates.prescribedBy !== undefined) payload.prescribed_by = updates.prescribedBy ?? null;
  if (updates.refillsRemaining !== undefined) {
    payload.refills_remaining = updates.refillsRemaining ?? null;
  }
  if (updates.quantity !== undefined) payload.quantity = updates.quantity ?? null;
  if (updates.sideEffects !== undefined) payload.side_effects = updates.sideEffects ?? null;
  return payload;
}

export function mapScheduleRow(row: ScheduleRow): Schedule {
  return {
    id: row.id,
    medicineId: row.medicine_id,
    frequencyType: row.frequency_type,
    timesOfDay: Array.isArray(row.times_of_day) ? row.times_of_day : [],
    daysOfWeek: row.days_of_week ?? undefined,
    intervalDays: row.interval_days ?? undefined,
    intervalHours: row.interval_hours ?? undefined,
    startDate: row.start_date,
    endDate: row.end_date ?? undefined,
    dosageAmount: Number(row.dosage_amount),
    dosageUnit: row.dosage_unit,
    maxDosePerDay: row.max_dose_per_day !== null ? Number(row.max_dose_per_day) : undefined,
    maxDosePerIntake:
      row.max_dose_per_intake !== null ? Number(row.max_dose_per_intake) : undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapScheduleToInsert(
  schedule: Omit<Schedule, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
): ScheduleInsert {
  return {
    ...(schedule.id ? { id: schedule.id } : {}),
    medicine_id: schedule.medicineId,
    frequency_type: schedule.frequencyType,
    times_of_day: schedule.timesOfDay,
    days_of_week: schedule.daysOfWeek ?? null,
    interval_days: schedule.intervalDays ?? null,
    interval_hours: schedule.intervalHours ?? null,
    start_date: schedule.startDate.split('T')[0],
    end_date: schedule.endDate ? schedule.endDate.split('T')[0] : null,
    dosage_amount: schedule.dosageAmount,
    dosage_unit: schedule.dosageUnit,
    max_dose_per_day: schedule.maxDosePerDay ?? null,
    max_dose_per_intake: schedule.maxDosePerIntake ?? null,
  };
}

export function mapScheduleToUpdate(updates: Partial<Schedule>): ScheduleUpdate {
  const payload: ScheduleUpdate = {};
  if (updates.frequencyType !== undefined) payload.frequency_type = updates.frequencyType;
  if (updates.timesOfDay !== undefined) payload.times_of_day = updates.timesOfDay;
  if (updates.daysOfWeek !== undefined) payload.days_of_week = updates.daysOfWeek ?? null;
  if (updates.intervalDays !== undefined) payload.interval_days = updates.intervalDays ?? null;
  if (updates.intervalHours !== undefined) payload.interval_hours = updates.intervalHours ?? null;
  if (updates.startDate !== undefined) payload.start_date = updates.startDate.split('T')[0];
  if (updates.endDate !== undefined) {
    payload.end_date = updates.endDate ? updates.endDate.split('T')[0] : null;
  }
  if (updates.dosageAmount !== undefined) payload.dosage_amount = updates.dosageAmount;
  if (updates.dosageUnit !== undefined) payload.dosage_unit = updates.dosageUnit;
  if (updates.maxDosePerDay !== undefined) {
    payload.max_dose_per_day = updates.maxDosePerDay ?? null;
  }
  if (updates.maxDosePerIntake !== undefined) {
    payload.max_dose_per_intake = updates.maxDosePerIntake ?? null;
  }
  return payload;
}

export function mapDoseLogRow(row: DoseLogRow): DoseLog {
  return {
    id: row.id,
    userId: row.user_id,
    medicineId: row.medicine_id,
    scheduledTime: row.scheduled_time,
    takenTime: row.taken_time ?? undefined,
    status: row.status,
    notes: row.notes ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapDoseLogToInsert(
  log: Omit<DoseLog, 'id' | 'createdAt' | 'updatedAt' | 'userId'> & {
    id?: string;
    userId: string;
  }
): DoseLogInsert {
  return {
    ...(log.id ? { id: log.id } : {}),
    user_id: log.userId,
    medicine_id: log.medicineId,
    scheduled_time: log.scheduledTime,
    taken_time: log.takenTime ?? null,
    status: log.status,
    notes: log.notes ?? null,
  };
}

export function mapDoseLogToUpdate(updates: Partial<DoseLog>): DoseLogUpdate {
  const payload: DoseLogUpdate = {};
  if (updates.takenTime !== undefined) payload.taken_time = updates.takenTime ?? null;
  if (updates.status !== undefined) payload.status = updates.status;
  if (updates.notes !== undefined) payload.notes = updates.notes ?? null;
  return payload;
}

export function mapDiseaseProfileRow(row: DiseaseProfileRow): DiseaseProfile {
  return {
    id: row.id,
    userId: row.user_id,
    diseaseId: row.disease_id,
    diseaseName: row.disease_name,
    personalInfo: row.personal_info,
    symptoms: Array.isArray(row.symptoms) ? row.symptoms : [],
    lifestyle: row.lifestyle,
    medicationHistory: row.medication_history,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapDiseaseProfileToInsert(
  profile: Omit<DiseaseProfile, 'id' | 'createdAt' | 'updatedAt' | 'userId'> & {
    id?: string;
    userId: string;
  }
): DiseaseProfileInsert {
  return {
    ...(profile.id ? { id: profile.id } : {}),
    user_id: profile.userId,
    disease_id: profile.diseaseId,
    disease_name: profile.diseaseName,
    personal_info: profile.personalInfo,
    symptoms: profile.symptoms,
    lifestyle: profile.lifestyle,
    medication_history: profile.medicationHistory,
  };
}

export function mapDiseaseProfileToUpdate(
  updates: Partial<DiseaseProfile>
): DiseaseProfileUpdate {
  const payload: DiseaseProfileUpdate = {};
  if (updates.diseaseId !== undefined) payload.disease_id = updates.diseaseId;
  if (updates.diseaseName !== undefined) payload.disease_name = updates.diseaseName;
  if (updates.personalInfo !== undefined) payload.personal_info = updates.personalInfo;
  if (updates.symptoms !== undefined) payload.symptoms = updates.symptoms;
  if (updates.lifestyle !== undefined) payload.lifestyle = updates.lifestyle;
  if (updates.medicationHistory !== undefined) {
    payload.medication_history = updates.medicationHistory;
  }
  return payload;
}

export function mapPrescriptionRow(row: PrescriptionRow, signedUrl?: string): Prescription {
  return {
    id: row.id,
    userId: row.user_id,
    fileName: row.file_name,
    storagePath: row.storage_path ?? undefined,
    fileMimeType: row.file_mime_type ?? undefined,
    fileSizeBytes: row.file_size_bytes ?? undefined,
    signedUrl,
    uploadedAt: row.uploaded_at,
    parsedMedicines: Array.isArray(row.parsed_medicines) ? row.parsed_medicines : [],
    status: row.status,
    analysisResult: row.analysis_result ?? undefined,
    linkedDiseaseProfiles: Array.isArray(row.linked_disease_profiles)
      ? row.linked_disease_profiles
      : [],
    isAnalyzed: row.is_analyzed,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapPrescriptionToInsert(
  prescription: Omit<Prescription, 'id' | 'createdAt' | 'updatedAt' | 'signedUrl' | 'userId'> & {
    id?: string;
    userId: string;
  }
): PrescriptionInsert {
  return {
    ...(prescription.id ? { id: prescription.id } : {}),
    user_id: prescription.userId,
    file_name: prescription.fileName,
    storage_path: prescription.storagePath ?? null,
    file_mime_type: prescription.fileMimeType ?? null,
    file_size_bytes: prescription.fileSizeBytes ?? null,
    uploaded_at: prescription.uploadedAt,
    parsed_medicines: prescription.parsedMedicines,
    status: prescription.status,
    analysis_result: prescription.analysisResult ?? null,
    linked_disease_profiles: prescription.linkedDiseaseProfiles ?? [],
    is_analyzed: prescription.isAnalyzed ?? false,
  };
}

export function mapPrescriptionToUpdate(updates: Partial<Prescription>): PrescriptionUpdate {
  const payload: PrescriptionUpdate = {};
  if (updates.fileName !== undefined) payload.file_name = updates.fileName;
  if (updates.storagePath !== undefined) payload.storage_path = updates.storagePath ?? null;
  if (updates.fileMimeType !== undefined) payload.file_mime_type = updates.fileMimeType ?? null;
  if (updates.fileSizeBytes !== undefined) {
    payload.file_size_bytes = updates.fileSizeBytes ?? null;
  }
  if (updates.parsedMedicines !== undefined) payload.parsed_medicines = updates.parsedMedicines;
  if (updates.status !== undefined) payload.status = updates.status;
  if (updates.analysisResult !== undefined) {
    payload.analysis_result = updates.analysisResult ?? null;
  }
  if (updates.linkedDiseaseProfiles !== undefined) {
    payload.linked_disease_profiles = updates.linkedDiseaseProfiles;
  }
  if (updates.isAnalyzed !== undefined) payload.is_analyzed = updates.isAnalyzed;
  return payload;
}

export function mapNotificationRow(row: NotificationRow): Notification {
  return {
    id: row.id,
    userId: row.user_id,
    type: row.type,
    message: row.message,
    medicineId: row.medicine_id ?? undefined,
    read: row.is_read,
    createdAt: row.created_at,
  };
}

export function mapCaregiverLinkRow(row: CaregiverLinkRow): CaregiverLink {
  return {
    id: row.id,
    caregiverId: row.caregiver_id,
    patientId: row.patient_id,
    patientName: row.patient_name,
    caregiverName: row.caregiver_name ?? undefined,
    createdAt: row.created_at,
  };
}

export function mapOrderRow(row: OrderRow): Order {
  return {
    id: row.id,
    userId: row.user_id,
    vendor: row.vendor,
    items: Array.isArray(row.items) ? row.items : [],
    notes: row.notes ?? undefined,
    delivery: row.delivery,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapOrderToInsert(
  order: Omit<Order, 'id' | 'createdAt' | 'updatedAt' | 'userId'> & {
    id?: string;
    userId: string;
  }
): OrderInsert {
  return {
    ...(order.id ? { id: order.id } : {}),
    user_id: order.userId,
    vendor: order.vendor,
    items: order.items,
    notes: order.notes ?? null,
    delivery: order.delivery,
  };
}

export function mapOrderToUpdate(updates: Partial<Order>): OrderUpdate {
  const payload: OrderUpdate = {};
  if (updates.vendor !== undefined) payload.vendor = updates.vendor;
  if (updates.items !== undefined) payload.items = updates.items;
  if (updates.notes !== undefined) payload.notes = updates.notes ?? null;
  if (updates.delivery !== undefined) payload.delivery = updates.delivery;
  return payload;
}

export function mapAppointmentRow(row: AppointmentRow): Appointment {
  return {
    id: row.id,
    patientId: row.patient_id,
    doctorId: row.doctor_id,
    doctor: row.doctor,
    scheduledDate: row.scheduled_date,
    scheduledTime: row.scheduled_time,
    duration: row.duration,
    reason: row.reason,
    status: row.status,
    meetingUrl: row.meeting_url ?? undefined,
    notes: row.notes ?? undefined,
    createdAt: row.created_at,
    isInstant: row.is_instant,
    linkSentToDoctor: row.link_sent_to_doctor,
  };
}
