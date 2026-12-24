import { create } from 'zustand';
import { toast } from 'sonner';
import type {
  User,
  Medicine,
  Schedule,
  DoseLog,
  Notification,
  CaregiverLink,
  Prescription,
  DoseStatus,
  Order,
} from '@/types';
import type { DiseaseProfile } from '@/types/chronic-disease';
import {
  initEmail,
  sendNotificationEmail,
  sendPrescriptionUploadEmail,
  sendOrderEmail,
} from '@/services/email';
import { authService } from '@/services/api/auth-service';
import { medicinesService } from '@/services/api/medicines-service';
import { schedulesService } from '@/services/api/schedules-service';
import { doseLogsService } from '@/services/api/dose-logs-service';
import { diseaseProfilesService } from '@/services/api/disease-profiles-service';
import { prescriptionsService } from '@/services/api/prescriptions-service';
import { ordersService } from '@/services/api/orders-service';
import { notificationsService } from '@/services/api/notifications-service';
import { caregiverService, type PatientSnapshot } from '@/services/api/caregiver-service';

try {
  initEmail();
} catch {
  // Ignore init errors in SSR or test environments
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

const EMPTY_DATA_STATE = {
  medicines: [] as Medicine[],
  schedules: [] as Schedule[],
  doseLogs: [] as DoseLog[],
  notifications: [] as Notification[],
  caregiverLinks: [] as CaregiverLink[],
  patientLinks: [] as CaregiverLink[],
  patientSnapshots: {} as Record<string, PatientSnapshot>,
  prescriptions: [] as Prescription[],
  orders: [] as Order[],
  diseaseProfiles: [] as DiseaseProfile[],
};

interface AppState {
  // Auth
  user: User | null;
  isAuthenticated: boolean;
  isLoadingData: boolean;

  // User data (never persisted to localStorage — always sourced from Supabase)
  medicines: Medicine[];
  schedules: Schedule[];
  doseLogs: DoseLog[];
  notifications: Notification[];
  /** Links where current user is the caregiver monitoring patients */
  caregiverLinks: CaregiverLink[];
  /** Links where current user is the patient being monitored */
  patientLinks: CaregiverLink[];
  /** Read-only snapshots fetched for linked patients (caregiver view) */
  patientSnapshots: Record<string, PatientSnapshot>;
  prescriptions: Prescription[];
  orders: Order[];
  diseaseProfiles: DiseaseProfile[];

  // UI State
  elderlyMode: boolean;

  // Auth actions
  login: (user: User) => Promise<void>;
  logout: () => Promise<void>;
  clearSessionState: () => void;
  updateUser: (updates: Partial<User>) => Promise<void>;
  refreshData: () => Promise<void>;

  // Medicine actions
  addMedicine: (medicine: Medicine) => Promise<Medicine>;
  updateMedicine: (id: string, updates: Partial<Medicine>) => Promise<Medicine>;
  deleteMedicine: (id: string) => Promise<void>;

  // Schedule actions
  addSchedule: (schedule: Schedule) => Promise<Schedule>;
  updateSchedule: (id: string, updates: Partial<Schedule>) => Promise<Schedule>;
  deleteSchedule: (id: string) => Promise<void>;

  // Dose log actions
  addDoseLog: (log: DoseLog) => Promise<DoseLog>;
  updateDoseLog: (id: string, updates: Partial<DoseLog>) => Promise<DoseLog>;
  logDose: (
    medicineId: string,
    scheduledTime: string,
    status: DoseStatus,
    notes?: string
  ) => Promise<DoseLog>;

  // Notification actions
  addNotification: (notification: Notification) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  clearNotifications: () => Promise<void>;

  // Caregiver actions
  linkCaregiverByInviteCode: (inviteCode: string) => Promise<CaregiverLink>;
  loadPatientSnapshot: (patientId: string) => Promise<PatientSnapshot>;
  removeCaregiverLink: (id: string) => Promise<void>;

  // Prescription actions
  addPrescription: (prescription: Prescription, file?: File) => Promise<Prescription>;
  updatePrescription: (id: string, updates: Partial<Prescription>) => Promise<Prescription>;
  deletePrescription: (id: string) => Promise<void>;

  // Order actions
  addOrder: (order: Order) => Promise<Order>;
  updateOrder: (id: string, updates: Partial<Order>) => Promise<Order>;
  deleteOrder: (id: string) => Promise<void>;

  // Disease Profile actions
  addDiseaseProfile: (profile: DiseaseProfile) => Promise<DiseaseProfile>;
  updateDiseaseProfile: (id: string, updates: Partial<DiseaseProfile>) => Promise<DiseaseProfile>;
  deleteDiseaseProfile: (id: string) => Promise<void>;
  getDiseaseProfile: (id: string) => DiseaseProfile | undefined;

  // UI actions
  toggleElderlyMode: () => Promise<void>;

  // Stock management
  decrementStock: (medicineId: string, amount: number) => Promise<void>;
}

export const useStore = create<AppState>()((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoadingData: false,
  ...EMPTY_DATA_STATE,
  elderlyMode: false,

  clearSessionState: () => {
    set({
      user: null,
      isAuthenticated: false,
      isLoadingData: false,
      ...EMPTY_DATA_STATE,
      elderlyMode: false,
    });
  },

  refreshData: async () => {
    if (!get().isAuthenticated) return;
    set({ isLoadingData: true });
    try {
      const [
        medicinesRes,
        schedulesRes,
        doseLogsRes,
        notificationsRes,
        diseaseProfilesRes,
        prescriptionsRes,
        ordersRes,
        caregiverRes,
      ] = await Promise.all([
        medicinesService.getAll(),
        schedulesService.getAll(),
        doseLogsService.getAll(),
        notificationsService.getAll(),
        diseaseProfilesService.getAll(),
        prescriptionsService.getAll(),
        ordersService.getAll(),
        caregiverService.getAll(),
      ]);

      set({
        medicines: medicinesRes.medicines,
        schedules: schedulesRes.schedules,
        doseLogs: doseLogsRes.doseLogs,
        notifications: notificationsRes.notifications,
        diseaseProfiles: diseaseProfilesRes.profiles,
        prescriptions: prescriptionsRes.prescriptions,
        orders: ordersRes.orders,
        caregiverLinks: caregiverRes.caregiverLinks,
        patientLinks: caregiverRes.patientLinks,
      });

      // Preload read-only patient snapshots for caregivers
      if (caregiverRes.caregiverLinks.length > 0) {
        const snapshots = await Promise.allSettled(
          caregiverRes.caregiverLinks.map((link) =>
            caregiverService.getPatientSnapshot(link.patientId)
          )
        );
        const snapshotMap: Record<string, PatientSnapshot> = {};
        for (const res of snapshots) {
          if (res.status === 'fulfilled') {
            snapshotMap[res.value.patientId] = res.value;
          }
        }
        set({ patientSnapshots: snapshotMap });
      }
    } catch (error) {
      const message = getErrorMessage(error, 'Failed to load your data from Supabase');
      console.error('Failed to load user data:', error);
      toast.error(message);
    } finally {
      set({ isLoadingData: false });
    }
  },

  login: async (user) => {
    const previousUserId = get().user?.id;
    set({
      user,
      isAuthenticated: true,
      elderlyMode: user.elderlyMode,
      ...(previousUserId && previousUserId !== user.id ? EMPTY_DATA_STATE : {}),
    });
    await get().refreshData();
  },

  logout: async () => {
    try {
      await authService.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Remove any legacy cached store data so stale user records never survive logout
      try {
        localStorage.removeItem('medicine-reminder-storage');
        sessionStorage.clear();
      } catch {
        // Ignore storage errors
      }
      get().clearSessionState();
    }
  },

  updateUser: async (updates) => {
    const prevUser = get().user;
    if (!prevUser) return;

    const prevElderlyMode = get().elderlyMode;
    set({
      user: { ...prevUser, ...updates },
      ...(updates.elderlyMode !== undefined ? { elderlyMode: updates.elderlyMode } : {}),
    });

    try {
      const result = await authService.updateProfile(updates);
      set({ user: result.user, elderlyMode: result.user.elderlyMode });
    } catch (error) {
      set({ user: prevUser, elderlyMode: prevElderlyMode });
      const message = getErrorMessage(error, 'Failed to update profile');
      toast.error(message);
      throw error;
    }
  },

  // Medicines (optimistic + rollback)
  addMedicine: async (medicine) => {
    const prevMedicines = get().medicines;
    set({ medicines: [medicine, ...prevMedicines] });
    try {
      const result = await medicinesService.create(medicine);
      set((state) => ({
        medicines: state.medicines.map((m) => (m.id === medicine.id ? result.medicine : m)),
      }));
      return result.medicine;
    } catch (error) {
      set({ medicines: prevMedicines });
      toast.error(getErrorMessage(error, 'Failed to add medicine'));
      throw error;
    }
  },

  updateMedicine: async (id, updates) => {
    const prevMedicines = get().medicines;
    set({
      medicines: prevMedicines.map((m) => (m.id === id ? { ...m, ...updates } : m)),
    });
    try {
      const result = await medicinesService.update(id, updates);
      set((state) => ({
        medicines: state.medicines.map((m) => (m.id === id ? result.medicine : m)),
      }));
      return result.medicine;
    } catch (error) {
      set({ medicines: prevMedicines });
      toast.error(getErrorMessage(error, 'Failed to update medicine'));
      throw error;
    }
  },

  deleteMedicine: async (id) => {
    const prevMedicines = get().medicines;
    const prevSchedules = get().schedules;
    const prevDoseLogs = get().doseLogs;
    set({
      medicines: prevMedicines.filter((m) => m.id !== id),
      schedules: prevSchedules.filter((s) => s.medicineId !== id),
      doseLogs: prevDoseLogs.filter((l) => l.medicineId !== id),
    });
    try {
      await medicinesService.delete(id);
    } catch (error) {
      set({
        medicines: prevMedicines,
        schedules: prevSchedules,
        doseLogs: prevDoseLogs,
      });
      toast.error(getErrorMessage(error, 'Failed to delete medicine'));
      throw error;
    }
  },

  // Schedules (optimistic + rollback)
  addSchedule: async (schedule) => {
    const prevSchedules = get().schedules;
    set({ schedules: [schedule, ...prevSchedules] });
    try {
      const result = await schedulesService.create(schedule);
      set((state) => ({
        schedules: state.schedules.map((s) => (s.id === schedule.id ? result.schedule : s)),
      }));
      return result.schedule;
    } catch (error) {
      set({ schedules: prevSchedules });
      toast.error(getErrorMessage(error, 'Failed to add schedule'));
      throw error;
    }
  },

  updateSchedule: async (id, updates) => {
    const prevSchedules = get().schedules;
    set({
      schedules: prevSchedules.map((s) => (s.id === id ? { ...s, ...updates } : s)),
    });
    try {
      const result = await schedulesService.update(id, updates);
      set((state) => ({
        schedules: state.schedules.map((s) => (s.id === id ? result.schedule : s)),
      }));
      return result.schedule;
    } catch (error) {
      set({ schedules: prevSchedules });
      toast.error(getErrorMessage(error, 'Failed to update schedule'));
      throw error;
    }
  },

  deleteSchedule: async (id) => {
    const prevSchedules = get().schedules;
    set({ schedules: prevSchedules.filter((s) => s.id !== id) });
    try {
      await schedulesService.delete(id);
    } catch (error) {
      set({ schedules: prevSchedules });
      toast.error(getErrorMessage(error, 'Failed to delete schedule'));
      throw error;
    }
  },

  // Dose logs (optimistic + rollback)
  addDoseLog: async (log) => {
    const prevLogs = get().doseLogs;
    set({ doseLogs: [log, ...prevLogs] });
    try {
      const result = await doseLogsService.create(log);
      set((state) => ({
        doseLogs: state.doseLogs.map((l) => (l.id === log.id ? result.doseLog : l)),
      }));
      return result.doseLog;
    } catch (error) {
      set({ doseLogs: prevLogs });
      toast.error(getErrorMessage(error, 'Failed to add dose log'));
      throw error;
    }
  },

  updateDoseLog: async (id, updates) => {
    const prevLogs = get().doseLogs;
    set({
      doseLogs: prevLogs.map((l) => (l.id === id ? { ...l, ...updates } : l)),
    });
    try {
      const result = await doseLogsService.update(id, updates);
      set((state) => ({
        doseLogs: state.doseLogs.map((l) => (l.id === id ? result.doseLog : l)),
      }));
      return result.doseLog;
    } catch (error) {
      set({ doseLogs: prevLogs });
      toast.error(getErrorMessage(error, 'Failed to update dose log'));
      throw error;
    }
  },

  logDose: async (medicineId, scheduledTime, status, notes) => {
    const userId = get().user?.id ?? '';
    const tempId = crypto.randomUUID();
    const optimisticLog: DoseLog = {
      id: tempId,
      userId,
      medicineId,
      scheduledTime,
      takenTime: status === 'TAKEN' ? new Date().toISOString() : undefined,
      status,
      notes,
    };

    const prevLogs = get().doseLogs;
    set({ doseLogs: [optimisticLog, ...prevLogs] });

    try {
      const result = await doseLogsService.create(optimisticLog);
      set((state) => ({
        doseLogs: state.doseLogs.map((l) => (l.id === tempId ? result.doseLog : l)),
      }));

      if (status === 'TAKEN') {
        const schedule = get().schedules.find((s) => s.medicineId === medicineId);
        if (schedule) {
          await get().decrementStock(medicineId, schedule.dosageAmount);
        }
      }

      return result.doseLog;
    } catch (error) {
      set({ doseLogs: prevLogs });
      toast.error(getErrorMessage(error, 'Failed to log dose'));
      throw error;
    }
  },

  // Notifications
  addNotification: async (notification) => {
    const prevNotifications = get().notifications;
    set({ notifications: [notification, ...prevNotifications] });

    try {
      const result = await notificationsService.create({
        id: notification.id,
        type: notification.type,
        message: notification.message,
        medicineId: notification.medicineId,
        read: notification.read,
      });
      set((state) => ({
        notifications: state.notifications.map((n) =>
          n.id === notification.id ? result.notification : n
        ),
      }));

      const user = get().user;
      const settings = user?.notificationSettings;
      const enabledByType: Record<Notification['type'], boolean> = {
        DOSE_DUE: settings?.doseReminders ?? false,
        MISSED_DOSE: settings?.missedDoseAlerts ?? false,
        REFILL_WARNING: settings?.refillWarnings ?? false,
        CAREGIVER_ALERT: settings?.missedDoseAlerts ?? false,
      };
      if (settings?.emailEnabled && enabledByType[notification.type] && user) {
        void sendNotificationEmail(result.notification, user).catch(() => {});
      }
    } catch (error) {
      set({ notifications: prevNotifications });
      toast.error(getErrorMessage(error, 'Failed to save notification'));
    }
  },

  markNotificationRead: async (id) => {
    const prevNotifications = get().notifications;
    set({
      notifications: prevNotifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    });
    try {
      await notificationsService.markAsRead(id);
    } catch (error) {
      set({ notifications: prevNotifications });
      toast.error(getErrorMessage(error, 'Failed to mark notification as read'));
    }
  },

  clearNotifications: async () => {
    const prevNotifications = get().notifications;
    set({
      notifications: prevNotifications.map((n) => ({ ...n, read: true })),
    });
    try {
      await notificationsService.markAllAsRead();
    } catch (error) {
      set({ notifications: prevNotifications });
      toast.error(getErrorMessage(error, 'Failed to mark notifications as read'));
    }
  },

  // Caregiver links
  linkCaregiverByInviteCode: async (inviteCode) => {
    try {
      const result = await caregiverService.linkByInviteCode(inviteCode);
      set((state) => ({
        caregiverLinks: [result.link, ...state.caregiverLinks],
      }));
      await get().loadPatientSnapshot(result.link.patientId);
      return result.link;
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to link patient'));
      throw error;
    }
  },

  loadPatientSnapshot: async (patientId) => {
    try {
      const snapshot = await caregiverService.getPatientSnapshot(patientId);
      set((state) => ({
        patientSnapshots: {
          ...state.patientSnapshots,
          [patientId]: snapshot,
        },
      }));
      return snapshot;
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load patient records'));
      throw error;
    }
  },

  removeCaregiverLink: async (id) => {
    const prevCaregiverLinks = get().caregiverLinks;
    const prevPatientLinks = get().patientLinks;
    const prevSnapshots = get().patientSnapshots;

    const removedLink = prevCaregiverLinks.find((l) => l.id === id);
    const nextSnapshots = { ...prevSnapshots };
    if (removedLink) {
      delete nextSnapshots[removedLink.patientId];
    }

    set({
      caregiverLinks: prevCaregiverLinks.filter((l) => l.id !== id),
      patientLinks: prevPatientLinks.filter((l) => l.id !== id),
      patientSnapshots: nextSnapshots,
    });

    try {
      await caregiverService.delete(id);
    } catch (error) {
      set({
        caregiverLinks: prevCaregiverLinks,
        patientLinks: prevPatientLinks,
        patientSnapshots: prevSnapshots,
      });
      toast.error(getErrorMessage(error, 'Failed to remove caregiver link'));
      throw error;
    }
  },

  // Prescriptions (optimistic + rollback)
  addPrescription: async (prescription, file) => {
    const prevPrescriptions = get().prescriptions;
    set({ prescriptions: [prescription, ...prevPrescriptions] });
    try {
      const result = await prescriptionsService.create(prescription, file);
      set((state) => ({
        prescriptions: state.prescriptions.map((p) =>
          p.id === prescription.id ? result.prescription : p
        ),
      }));

      const user = get().user;
      if (user?.notificationsEnabled && user.notificationSettings.emailEnabled) {
        void sendPrescriptionUploadEmail(result.prescription, user).catch(() => {});
      }
      return result.prescription;
    } catch (error) {
      set({ prescriptions: prevPrescriptions });
      toast.error(getErrorMessage(error, 'Failed to save prescription'));
      throw error;
    }
  },

  updatePrescription: async (id, updates) => {
    const prevPrescriptions = get().prescriptions;
    set({
      prescriptions: prevPrescriptions.map((p) => (p.id === id ? { ...p, ...updates } : p)),
    });
    try {
      const result = await prescriptionsService.update(id, updates);
      set((state) => ({
        prescriptions: state.prescriptions.map((p) => (p.id === id ? result.prescription : p)),
      }));
      return result.prescription;
    } catch (error) {
      set({ prescriptions: prevPrescriptions });
      toast.error(getErrorMessage(error, 'Failed to update prescription'));
      throw error;
    }
  },

  deletePrescription: async (id) => {
    const prevPrescriptions = get().prescriptions;
    set({ prescriptions: prevPrescriptions.filter((p) => p.id !== id) });
    try {
      await prescriptionsService.delete(id);
    } catch (error) {
      set({ prescriptions: prevPrescriptions });
      toast.error(getErrorMessage(error, 'Failed to delete prescription'));
      throw error;
    }
  },

  // Orders (optimistic + rollback, persists linked stock increment)
  addOrder: async (order) => {
    const prevOrders = get().orders;
    const prevMedicines = get().medicines;
    set({ orders: [order, ...prevOrders] });

    try {
      const result = await ordersService.create(order);
      set((state) => ({
        orders: state.orders.map((o) => (o.id === order.id ? result.order : o)),
      }));

      // Persist stock increment for any linked medicines
      const increments = new Map<string, number>();
      for (const item of order.items) {
        if (item.medicineId && item.quantity > 0) {
          increments.set(item.medicineId, (increments.get(item.medicineId) ?? 0) + item.quantity);
        }
      }

      if (increments.size > 0) {
        await Promise.all(
          Array.from(increments.entries()).map(async ([medId, qty]) => {
            const med = get().medicines.find((m) => m.id === medId);
            if (!med) return;
            const newStock = (med.stockCount ?? 0) + qty;
            await get().updateMedicine(medId, { stockCount: newStock });
          })
        );
      }

      const user = get().user;
      if (
        user?.notificationSettings.orderNotifications &&
        user.notificationSettings.emailEnabled
      ) {
        void sendOrderEmail(result.order, user).catch(() => {});
      }

      return result.order;
    } catch (error) {
      set({ orders: prevOrders, medicines: prevMedicines });
      toast.error(getErrorMessage(error, 'Failed to add order'));
      throw error;
    }
  },

  updateOrder: async (id, updates) => {
    const prevOrders = get().orders;
    set({
      orders: prevOrders.map((o) => (o.id === id ? { ...o, ...updates } : o)),
    });
    try {
      const result = await ordersService.update(id, updates);
      set((state) => ({
        orders: state.orders.map((o) => (o.id === id ? result.order : o)),
      }));
      return result.order;
    } catch (error) {
      set({ orders: prevOrders });
      toast.error(getErrorMessage(error, 'Failed to update order'));
      throw error;
    }
  },

  deleteOrder: async (id) => {
    const prevOrders = get().orders;
    set({ orders: prevOrders.filter((o) => o.id !== id) });
    try {
      await ordersService.delete(id);
    } catch (error) {
      set({ orders: prevOrders });
      toast.error(getErrorMessage(error, 'Failed to delete order'));
      throw error;
    }
  },

  // Disease profiles (optimistic + rollback)
  addDiseaseProfile: async (profile) => {
    const prevProfiles = get().diseaseProfiles;
    set({ diseaseProfiles: [profile, ...prevProfiles] });
    try {
      const result = await diseaseProfilesService.create(profile);
      set((state) => ({
        diseaseProfiles: state.diseaseProfiles.map((p) =>
          p.id === profile.id ? result.profile : p
        ),
      }));
      return result.profile;
    } catch (error) {
      set({ diseaseProfiles: prevProfiles });
      toast.error(getErrorMessage(error, 'Failed to add disease profile'));
      throw error;
    }
  },

  updateDiseaseProfile: async (id, updates) => {
    const prevProfiles = get().diseaseProfiles;
    set({
      diseaseProfiles: prevProfiles.map((p) => (p.id === id ? { ...p, ...updates } : p)),
    });
    try {
      const result = await diseaseProfilesService.update(id, updates);
      set((state) => ({
        diseaseProfiles: state.diseaseProfiles.map((p) => (p.id === id ? result.profile : p)),
      }));
      return result.profile;
    } catch (error) {
      set({ diseaseProfiles: prevProfiles });
      toast.error(getErrorMessage(error, 'Failed to update disease profile'));
      throw error;
    }
  },

  deleteDiseaseProfile: async (id) => {
    const prevProfiles = get().diseaseProfiles;
    set({ diseaseProfiles: prevProfiles.filter((p) => p.id !== id) });
    try {
      await diseaseProfilesService.delete(id);
    } catch (error) {
      set({ diseaseProfiles: prevProfiles });
      toast.error(getErrorMessage(error, 'Failed to delete disease profile'));
      throw error;
    }
  },

  getDiseaseProfile: (id) => get().diseaseProfiles.find((p) => p.id === id),

  // UI actions
  toggleElderlyMode: async () => {
    const prevElderlyMode = get().elderlyMode;
    const prevUser = get().user;
    const newMode = !prevElderlyMode;

    set({
      elderlyMode: newMode,
      user: prevUser ? { ...prevUser, elderlyMode: newMode } : null,
    });

    if (prevUser) {
      try {
        const result = await authService.updateProfile({ elderlyMode: newMode });
        set({ user: result.user, elderlyMode: result.user.elderlyMode });
      } catch (error) {
        set({ elderlyMode: prevElderlyMode, user: prevUser });
        toast.error(getErrorMessage(error, 'Failed to save accessibility setting'));
        throw error;
      }
    }
  },

  // Stock management
  decrementStock: async (medicineId, amount) => {
    const prevMedicines = get().medicines;
    const medicine = prevMedicines.find((m) => m.id === medicineId);
    if (!medicine) return;

    const currentStock = medicine.stockCount ?? 0;
    const threshold = medicine.refillThreshold ?? 10;
    const newStock = Math.max(0, currentStock - amount);

    set({
      medicines: prevMedicines.map((m) =>
        m.id === medicineId ? { ...m, stockCount: newStock } : m
      ),
    });

    try {
      await medicinesService.update(medicineId, { stockCount: newStock });

      if (newStock <= threshold && newStock > 0) {
        const notification: Notification = {
          id: crypto.randomUUID(),
          userId: get().user?.id || '',
          type: 'REFILL_WARNING',
          message: `${medicine.name} is running low. Only ${newStock} ${medicine.form}(s) remaining.`,
          medicineId: medicine.id,
          createdAt: new Date().toISOString(),
          read: false,
        };
        await get().addNotification(notification);
      }
    } catch (error) {
      set({ medicines: prevMedicines });
      toast.error(getErrorMessage(error, 'Failed to update stock'));
    }
  },
}));
