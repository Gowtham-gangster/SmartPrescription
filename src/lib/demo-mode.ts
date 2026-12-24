import type {
  CaregiverLink,
  DoseLog,
  Medicine,
  Notification,
  Order,
  Prescription,
  Schedule,
  User,
} from '@/types';
import type { Appointment } from '@/types/appointment';
import type { DiseaseProfile } from '@/types/chronic-disease';
import { doctors } from '@/data/doctors';
import { DEFAULT_NOTIFICATION_SETTINGS } from '@/services/api/mappers';

/**
 * Local Demo Mode (ONLY active when VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are unset).
 * When Supabase environment variables are configured, this module is never used.
 */

export const DEMO_PATIENT_ID = '00000000-0000-4000-8000-000000000001';
export const DEMO_CAREGIVER_ID = '00000000-0000-4000-8000-000000000002';
export const DEMO_INVITE_CODE = 'DEMO2026';

export const DEMO_ACCOUNTS = {
  patient: {
    email: 'patient.demo@example.com',
    password: 'DemoPass!123',
    role: 'PATIENT' as const,
    label: 'Demo Patient',
  },
  caregiver: {
    email: 'caregiver.demo@example.com',
    password: 'DemoPass!123',
    role: 'CAREGIVER' as const,
    label: 'Demo Caregiver',
  },
};

const STORAGE_KEY = 'smartprescription_local_demo_v1';
const SESSION_KEY = 'smartprescription_local_demo_session_v1';

interface DemoAccountRecord {
  email: string;
  password: string;
  user: User;
}

interface DemoDatabase {
  accounts: DemoAccountRecord[];
  medicines: Medicine[];
  schedules: Schedule[];
  doseLogs: DoseLog[];
  notifications: Notification[];
  caregiverLinks: CaregiverLink[];
  prescriptions: Prescription[];
  orders: Order[];
  diseaseProfiles: DiseaseProfile[];
  appointments: Appointment[];
}

function daysAgoIso(days: number, time: string): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  const ymd = date.toISOString().split('T')[0];
  return `${ymd}T${time}:00.000Z`;
}

function createInitialSeed(): DemoDatabase {
  const today = new Date().toISOString().split('T')[0];
  const nowIso = new Date().toISOString();

  const patientUser: User = {
    id: DEMO_PATIENT_ID,
    name: 'Alex Morgan (Demo)',
    email: DEMO_ACCOUNTS.patient.email,
    role: 'PATIENT',
    elderlyMode: false,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    caregiverInviteCode: DEMO_INVITE_CODE,
    voiceRemindersEnabled: true,
    notificationsEnabled: true,
    notificationSettings: { ...DEFAULT_NOTIFICATION_SETTINGS },
    age: 58,
    phone: '+1-555-0199',
    address: '100 Demo Street, Sample City',
    emergencyContact: {
      name: 'Jordan Morgan',
      phone: '+1-555-0188',
      relationship: 'Family',
    },
    createdAt: nowIso,
  };

  const caregiverUser: User = {
    id: DEMO_CAREGIVER_ID,
    name: 'Jordan Morgan (Demo)',
    email: DEMO_ACCOUNTS.caregiver.email,
    role: 'CAREGIVER',
    elderlyMode: false,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    voiceRemindersEnabled: true,
    notificationsEnabled: true,
    notificationSettings: { ...DEFAULT_NOTIFICATION_SETTINGS },
    phone: '+1-555-0188',
    createdAt: nowIso,
  };

  const med1Id = '10000000-0000-4000-8000-000000000001';
  const med2Id = '10000000-0000-4000-8000-000000000002';
  const med3Id = '10000000-0000-4000-8000-000000000003';

  const medicines: Medicine[] = [
    {
      id: med1Id,
      userId: DEMO_PATIENT_ID,
      name: 'Metformin',
      nickname: 'Morning Sugar Pill',
      strength: '500mg',
      form: 'tablet',
      colorTag: 'blue',
      stockCount: 28,
      refillThreshold: 7,
      instructions: 'Take with meals',
      createdAt: nowIso,
    },
    {
      id: med2Id,
      userId: DEMO_PATIENT_ID,
      name: 'Lisinopril',
      nickname: 'Blood Pressure',
      strength: '10mg',
      form: 'tablet',
      colorTag: 'teal',
      stockCount: 6,
      refillThreshold: 7,
      instructions: 'Take once daily in the morning',
      createdAt: nowIso,
    },
    {
      id: med3Id,
      userId: DEMO_PATIENT_ID,
      name: 'Vitamin D3',
      strength: '1000 IU',
      form: 'capsule',
      colorTag: 'yellow',
      stockCount: 45,
      refillThreshold: 10,
      instructions: 'Take after lunch',
      createdAt: nowIso,
    },
  ];

  const schedules: Schedule[] = [
    {
      id: '20000000-0000-4000-8000-000000000001',
      medicineId: med1Id,
      frequencyType: 'DAILY',
      timesOfDay: ['08:00', '20:00'],
      startDate: daysAgoIso(30, '00:00').split('T')[0],
      dosageAmount: 1,
      dosageUnit: 'tablet',
      maxDosePerIntake: 1,
      maxDosePerDay: 2,
    },
    {
      id: '20000000-0000-4000-8000-000000000002',
      medicineId: med2Id,
      frequencyType: 'DAILY',
      timesOfDay: ['09:00'],
      startDate: daysAgoIso(30, '00:00').split('T')[0],
      dosageAmount: 1,
      dosageUnit: 'tablet',
    },
    {
      id: '20000000-0000-4000-8000-000000000003',
      medicineId: med3Id,
      frequencyType: 'DAILY',
      timesOfDay: ['13:00'],
      startDate: daysAgoIso(30, '00:00').split('T')[0],
      dosageAmount: 1,
      dosageUnit: 'capsule',
    },
  ];

  const doseLogs: DoseLog[] = [
    {
      id: '30000000-0000-4000-8000-000000000001',
      userId: DEMO_PATIENT_ID,
      medicineId: med1Id,
      scheduledTime: daysAgoIso(1, '08:00'),
      takenTime: daysAgoIso(1, '08:05'),
      status: 'TAKEN',
      notes: 'Taken with breakfast',
    },
    {
      id: '30000000-0000-4000-8000-000000000002',
      userId: DEMO_PATIENT_ID,
      medicineId: med1Id,
      scheduledTime: daysAgoIso(1, '20:00'),
      takenTime: daysAgoIso(1, '20:10'),
      status: 'TAKEN',
    },
    {
      id: '30000000-0000-4000-8000-000000000003',
      userId: DEMO_PATIENT_ID,
      medicineId: med2Id,
      scheduledTime: daysAgoIso(1, '09:00'),
      status: 'MISSED',
    },
    {
      id: '30000000-0000-4000-8000-000000000004',
      userId: DEMO_PATIENT_ID,
      medicineId: med3Id,
      scheduledTime: daysAgoIso(2, '13:00'),
      takenTime: daysAgoIso(2, '13:15'),
      status: 'TAKEN',
    },
  ];

  const notifications: Notification[] = [
    {
      id: '40000000-0000-4000-8000-000000000001',
      userId: DEMO_PATIENT_ID,
      type: 'REFILL_WARNING',
      message: 'Lisinopril is running low. Only 6 tablet(s) remaining.',
      medicineId: med2Id,
      createdAt: nowIso,
      read: false,
    },
  ];

  const caregiverLinks: CaregiverLink[] = [
    {
      id: '50000000-0000-4000-8000-000000000001',
      caregiverId: DEMO_CAREGIVER_ID,
      patientId: DEMO_PATIENT_ID,
      patientName: patientUser.name,
      caregiverName: caregiverUser.name,
      createdAt: daysAgoIso(7, '10:00'),
    },
  ];

  const prescriptions: Prescription[] = [
    {
      id: '60000000-0000-4000-8000-000000000001',
      userId: DEMO_PATIENT_ID,
      fileName: 'sample-prescription-demo.png',
      uploadedAt: daysAgoIso(10, '14:00'),
      status: 'processed',
      parsedMedicines: [
        {
          name: 'Metformin',
          strength: '500mg',
          frequency: 'Twice daily',
          instructions: 'Take with meals',
          confirmed: true,
        },
        {
          name: 'Lisinopril',
          strength: '10mg',
          frequency: 'Once daily',
          confirmed: true,
        },
      ],
      linkedDiseaseProfiles: [],
      isAnalyzed: true,
    },
  ];

  const diseaseProfiles: DiseaseProfile[] = [
    {
      id: '70000000-0000-4000-8000-000000000001',
      userId: DEMO_PATIENT_ID,
      diseaseId: 'diabetes',
      diseaseName: 'Type 2 Diabetes',
      personalInfo: { age: 58, gender: 'other' },
      symptoms: ['fatigue', 'increased thirst'],
      lifestyle: {
        diet: 'average',
        exerciseFrequency: 'weekly',
        smokingStatus: 'never',
        alcoholConsumption: 'none',
      },
      medicationHistory: 'Metformin 500mg twice daily',
      createdAt: daysAgoIso(14, '09:00'),
      updatedAt: daysAgoIso(2, '09:00'),
    },
  ];

  const orders: Order[] = [
    {
      id: '80000000-0000-4000-8000-000000000001',
      userId: DEMO_PATIENT_ID,
      vendor: { name: 'Apollo Pharmacy (Sample)' },
      items: [
        {
          id: 'item-1',
          medicineId: med2Id,
          name: 'Lisinopril',
          strength: '10mg',
          quantity: 30,
          unit: 'tabs',
        },
      ],
      delivery: { status: 'pending', expectedDate: today },
      createdAt: daysAgoIso(1, '12:00'),
    },
  ];

  const sampleDoctor = doctors[0];
  const appointments: Appointment[] = sampleDoctor
    ? [
        {
          id: '90000000-0000-4000-8000-000000000001',
          patientId: DEMO_PATIENT_ID,
          doctorId: sampleDoctor.id,
          doctor: sampleDoctor,
          scheduledDate: daysAgoIso(-2, '00:00').split('T')[0],
          scheduledTime: '10:30',
          duration: 30,
          reason: 'Routine medication review (demo)',
          status: 'scheduled',
          meetingUrl: 'https://meet.jit.si/smartprescription-demo-room',
          createdAt: nowIso,
        },
      ]
    : [];

  return {
    accounts: [
      {
        email: DEMO_ACCOUNTS.patient.email,
        password: DEMO_ACCOUNTS.patient.password,
        user: patientUser,
      },
      {
        email: DEMO_ACCOUNTS.caregiver.email,
        password: DEMO_ACCOUNTS.caregiver.password,
        user: caregiverUser,
      },
    ],
    medicines,
    schedules,
    doseLogs,
    notifications,
    caregiverLinks,
    prescriptions,
    orders,
    diseaseProfiles,
    appointments,
  };
}

export function loadDemoDb(): DemoDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as DemoDatabase;
    }
  } catch {
    // Fall back to fresh seed
  }
  const seed = createInitialSeed();
  saveDemoDb(seed);
  return seed;
}

export function saveDemoDb(db: DemoDatabase): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota issues
  }
}

export function getDemoSessionUserId(): string | null {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function setDemoSessionUserId(userId: string | null): void {
  try {
    if (userId) {
      localStorage.setItem(SESSION_KEY, userId);
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // Ignore storage issues
  }
}

export function requireDemoUserId(): string {
  const userId = getDemoSessionUserId();
  if (!userId) {
    throw new Error('Please sign in to the demo account first.');
  }
  return userId;
}

export function generateDemoInviteCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return code;
}
