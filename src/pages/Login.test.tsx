import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { Login } from './Login';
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

describe('Login Authentication Flow', () => {
  const mockLogin = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useStore).mockReturnValue({
      login: mockLogin,
    } as ReturnType<typeof useStore>);
  });

  it('signs in with valid credentials and loads user profile', async () => {
    vi.mocked(authService.login).mockResolvedValue({ user: mockUser });

    render(
      <BrowserRouter>
        <Login />
      </BrowserRouter>
    );

    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'test@example.com' } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'password123' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(authService.login).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: 'password123',
      });
    });

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith(mockUser);
    });
  });

  it('shows error message when login fails with invalid credentials', async () => {
    const { toast } = await import('sonner');
    vi.mocked(authService.login).mockRejectedValue(new Error('Invalid login credentials'));

    render(
      <BrowserRouter>
        <Login />
      </BrowserRouter>
    );

    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'wrong@example.com' } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'wrongpassword' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Invalid login credentials');
    });
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it('supports sending a password reset email', async () => {
    const { toast } = await import('sonner');
    vi.mocked(authService.resetPassword).mockResolvedValue();

    render(
      <BrowserRouter>
        <Login />
      </BrowserRouter>
    );

    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'test@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: /forgot password/i }));

    await waitFor(() => {
      expect(authService.resetPassword).toHaveBeenCalledWith('test@example.com');
      expect(toast.success).toHaveBeenCalled();
    });
  });

  it('requires email and password fields', () => {
    render(
      <BrowserRouter>
        <Login />
      </BrowserRouter>
    );

    const emailInput = screen.getByLabelText(/email/i) as HTMLInputElement;
    const passwordInput = screen.getByLabelText(/password/i) as HTMLInputElement;

    expect(emailInput.required).toBe(true);
    expect(passwordInput.required).toBe(true);
    expect(emailInput.type).toBe('email');
    expect(passwordInput.type).toBe('password');
  });

  it('does not call login on empty submit', () => {
    render(
      <BrowserRouter>
        <Login />
      </BrowserRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(authService.login).not.toHaveBeenCalled();
  });
});
