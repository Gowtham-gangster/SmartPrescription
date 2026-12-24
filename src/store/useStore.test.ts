import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useStore } from './useStore';
import { authService } from '@/services/api/auth-service';
import { medicinesService } from '@/services/api/medicines-service';
import { caregiverService } from '@/services/api/caregiver-service';
import { DEFAULT_NOTIFICATION_SETTINGS } from '@/services/api/mappers';
import type { CaregiverLink, Medicine, User } from '@/types';

vi.mock('@/services/api/auth-service');
vi.mock('@/services/api/medicines-service');
vi.mock('@/services/api/schedules-service');
vi.mock('@/services/api/dose-logs-service');
vi.mock('@/services/api/disease-profiles-service');
vi.mock('@/services/api/prescriptions-service');
vi.mock('@/services/api/orders-service');
vi.mock('@/services/api/notifications-service');
vi.mock('@/services/api/caregiver-service');
vi.mock('@/services/email', () => ({
  initEmail: vi.fn(),
  sendNotificationEmail: vi.fn(),
  sendPrescriptionUploadEmail: vi.fn(),
  sendOrderEmail: vi.fn(),
}));
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const mockUser: User = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Test User',
  email: 'test@example.com',
  role: 'PATIENT',
  elderlyMode: false,
  timezone: 'UTC',
  voiceRemindersEnabled: true,
  notificationsEnabled: true,
  notificationSettings: DEFAULT_NOTIFICATION_SETTINGS,
};

const mockMedicine: Medicine = {
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  userId: mockUser.id,
  name: 'Aspirin',
  strength: '100mg',
  form: 'tablet',
  stockCount: 30,
  refillThreshold: 5,
  createdAt: '2026-01-01T00:00:00.000Z',
};

const mockLink: CaregiverLink = {
  id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  caregiverId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  patientId: mockUser.id,
  patientName: 'Test User',
  createdAt: '2026-01-01T00:00:00.000Z',
};

describe('useStore Supabase state & rollback', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    localStorage.clear();
    useStore.getState().clearSessionState();
  });

  it('clears all user data and storage on logout', async () => {
    sessionStorage.setItem('temp_flag', '1');
    localStorage.setItem('medicine-reminder-storage', '{"stale":true}');

    useStore.setState({
      user: mockUser,
      isAuthenticated: true,
      medicines: [mockMedicine],
      caregiverLinks: [mockLink],
      elderlyMode: true,
    });

    vi.mocked(authService.logout).mockResolvedValue();

    await useStore.getState().logout();

    expect(authService.logout).toHaveBeenCalled();
    expect(sessionStorage.length).toBe(0);
    expect(localStorage.getItem('medicine-reminder-storage')).toBeNull();

    const state = useStore.getState();
    expect(state.user).toBeNull();
    expect(state.isAuthenticated).toBe(false);
    expect(state.medicines).toEqual([]);
    expect(state.caregiverLinks).toEqual([]);
    expect(state.elderlyMode).toBe(false);
  });

  it('clears local state even if authService.logout throws', async () => {
    useStore.setState({
      user: mockUser,
      isAuthenticated: true,
      medicines: [mockMedicine],
    });

    vi.mocked(authService.logout).mockRejectedValue(new Error('Network error'));

    await useStore.getState().logout();

    expect(useStore.getState().user).toBeNull();
    expect(useStore.getState().isAuthenticated).toBe(false);
    expect(useStore.getState().medicines).toEqual([]);
  });

  it('rolls back optimistic addMedicine and shows toast on Supabase error', async () => {
    const { toast } = await import('sonner');
    useStore.setState({ user: mockUser, isAuthenticated: true, medicines: [] });

    vi.mocked(medicinesService.create).mockRejectedValue(new Error('RLS denied'));

    await expect(useStore.getState().addMedicine(mockMedicine)).rejects.toThrow('RLS denied');

    expect(useStore.getState().medicines).toEqual([]);
    expect(toast.error).toHaveBeenCalledWith('RLS denied');
  });

  it('rolls back optimistic updateMedicine on Supabase error', async () => {
    useStore.setState({
      user: mockUser,
      isAuthenticated: true,
      medicines: [mockMedicine],
    });

    vi.mocked(medicinesService.update).mockRejectedValue(new Error('Update failed'));

    await expect(
      useStore.getState().updateMedicine(mockMedicine.id, { name: 'Changed' })
    ).rejects.toThrow('Update failed');

    expect(useStore.getState().medicines[0].name).toBe('Aspirin');
  });

  it('rolls back optimistic deleteMedicine on Supabase error', async () => {
    useStore.setState({
      user: mockUser,
      isAuthenticated: true,
      medicines: [mockMedicine],
    });

    vi.mocked(medicinesService.delete).mockRejectedValue(new Error('Delete failed'));

    await expect(useStore.getState().deleteMedicine(mockMedicine.id)).rejects.toThrow(
      'Delete failed'
    );

    expect(useStore.getState().medicines).toEqual([mockMedicine]);
  });

  it('rolls back optimistic removeCaregiverLink on Supabase error', async () => {
    useStore.setState({
      user: mockUser,
      isAuthenticated: true,
      caregiverLinks: [mockLink],
    });

    vi.mocked(caregiverService.delete).mockRejectedValue(new Error('Permission denied'));

    await expect(useStore.getState().removeCaregiverLink(mockLink.id)).rejects.toThrow(
      'Permission denied'
    );

    expect(useStore.getState().caregiverLinks).toEqual([mockLink]);
  });

  it('rolls back updateUser when profile update fails', async () => {
    useStore.setState({ user: mockUser, isAuthenticated: true });
    vi.mocked(authService.updateProfile).mockRejectedValue(new Error('Cannot update'));

    await expect(useStore.getState().updateUser({ name: 'Hacked' })).rejects.toThrow(
      'Cannot update'
    );

    expect(useStore.getState().user?.name).toBe('Test User');
  });
});
