import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { Signup } from './Signup';
import { authService } from '@/services/api/auth-service';
import { useStore } from '@/store/useStore';
import { DEFAULT_NOTIFICATION_SETTINGS } from '@/services/api/mappers';
import type { User } from '@/types';

vi.mock('@/services/api/auth-service');
vi.mock('@/store/useStore');
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => vi.fn(),
  };
});
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const mockUser: User = {
  id: '22222222-2222-4222-8222-222222222222',
  name: 'New User',
  email: 'newuser@example.com',
  role: 'PATIENT',
  elderlyMode: false,
  timezone: 'UTC',
  caregiverInviteCode: 'AB23CD45',
  voiceRemindersEnabled: true,
  notificationsEnabled: true,
  notificationSettings: DEFAULT_NOTIFICATION_SETTINGS,
};

function fillSignupForm(
  name: string,
  email: string,
  password: string,
  confirmPassword: string = password
) {
  fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: name } });
  fireEvent.change(screen.getByLabelText(/email/i), { target: { value: email } });
  fireEvent.change(screen.getByLabelText(/^password/i), { target: { value: password } });
  fireEvent.change(screen.getByLabelText(/confirm password/i), {
    target: { value: confirmPassword },
  });
}

describe('Signup Authentication Flow', () => {
  const mockLogin = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useStore).mockReturnValue({
      login: mockLogin,
    } as ReturnType<typeof useStore>);
  });

  it('creates account and logs in when signup returns an active session', async () => {
    vi.mocked(authService.signup).mockResolvedValue({
      user: mockUser,
      requiresEmailConfirmation: false,
    });

    render(
      <BrowserRouter>
        <Signup />
      </BrowserRouter>
    );

    fillSignupForm('New User', 'newuser@example.com', 'Password123');
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(authService.signup).toHaveBeenCalledWith({
        email: 'newuser@example.com',
        password: 'Password123',
        name: 'New User',
        role: 'PATIENT',
      });
    });

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith(mockUser);
    });
  });

  it('shows email confirmation screen when Supabase requires verification', async () => {
    vi.mocked(authService.signup).mockResolvedValue({
      user: null,
      requiresEmailConfirmation: true,
    });

    render(
      <BrowserRouter>
        <Signup />
      </BrowserRouter>
    );

    fillSignupForm('New User', 'verify@example.com', 'Password123');
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(screen.getByText(/check your email/i)).toBeDefined();
    });
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it('shows error message when signup fails with existing email', async () => {
    const { toast } = await import('sonner');
    vi.mocked(authService.signup).mockRejectedValue(
      new Error('User already registered with this email')
    );

    render(
      <BrowserRouter>
        <Signup />
      </BrowserRouter>
    );

    fillSignupForm('Existing User', 'existing@example.com', 'Password123');
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('User already registered with this email');
    });
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it('validates password length and confirmation match', async () => {
    render(
      <BrowserRouter>
        <Signup />
      </BrowserRouter>
    );

    fillSignupForm('Test User', 'test@example.com', '12345', '12345');
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(screen.getByText('Password must be at least 6 characters')).toBeDefined();
    });
    expect(authService.signup).not.toHaveBeenCalled();

    fillSignupForm('Test User', 'test@example.com', 'Password123', 'Mismatch123');
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(screen.getByText('Passwords do not match')).toBeDefined();
    });
    expect(authService.signup).not.toHaveBeenCalled();
  });

  it('allows selecting PATIENT or CAREGIVER role', () => {
    render(
      <BrowserRouter>
        <Signup />
      </BrowserRouter>
    );

    expect(screen.getByText(/I manage my own medications/i)).toBeDefined();
    expect(screen.getByText(/I help others with their meds/i)).toBeDefined();
  });
});
