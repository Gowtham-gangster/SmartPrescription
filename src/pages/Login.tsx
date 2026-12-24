import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ButtonEnhanced } from '@/components/ui/button-enhanced';
import { InputEnhanced } from '@/components/ui/input-enhanced';
import { CardEnhanced } from '@/components/ui/card-enhanced';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useStore } from '@/store/useStore';
import { authService } from '@/services/api/auth-service';
import { isSupabaseConfigured } from '@/lib/supabase';
import { DEMO_ACCOUNTS } from '@/lib/demo-mode';
import { Pill, ArrowLeft, Mail, Lock, Info } from 'lucide-react';
import { toast } from 'sonner';

export const Login = () => {
  const navigate = useNavigate();
  const { login } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const validateForm = () => {
    const newErrors: { email?: string; password?: string } = {};

    if (!email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!password) {
      newErrors.password = 'Password is required';
    } else if (password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    if (!validateForm()) return;

    setLoading(true);
    try {
      const response = await authService.login({ email, password });
      if (!response.user) {
        throw new Error('Invalid email or password');
      }
      await login(response.user);
      toast.success(`Welcome back, ${response.user.name}!`);
      navigate('/dashboard');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Invalid email or password';
      console.error('Login error:', error);
      toast.error(message);
      setErrors({ password: message });
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setErrors({ email: 'Enter your email address to receive a password reset link' });
      return;
    }
    setResetLoading(true);
    try {
      await authService.resetPassword(email);
      toast.success('Password reset email sent. Check your inbox.');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to send reset email';
      toast.error(message);
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="p-4 flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft size={18} aria-hidden="true" />
          Back to home
        </Link>
        <ThemeToggle compact />
      </header>

      <div className="flex-1 flex items-center justify-center p-4">
        <CardEnhanced variant="default" padding="lg" className="w-full max-w-md">
          <div className="text-center mb-6">
            <div className="w-12 h-12 bg-primary text-primary-foreground rounded-[12px] flex items-center justify-center mx-auto mb-4">
              <Pill size={24} aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-bold text-foreground mb-1">Welcome back</h1>
            <p className="text-sm text-muted-foreground">
              Sign in to your SmartPrescription account
            </p>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
            <InputEnhanced
              label="Email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors({ ...errors, email: undefined });
              }}
              placeholder="you@example.com"
              leftIcon={<Mail size={18} />}
              error={errors.email}
              required
            />

            <div className="space-y-1.5">
              <InputEnhanced
                label="Password"
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors({ ...errors, password: undefined });
                }}
                placeholder="••••••••"
                leftIcon={<Lock size={18} />}
                error={errors.password}
                required
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => void handleForgotPassword()}
                  disabled={resetLoading}
                  className="text-xs text-primary hover:underline font-medium disabled:opacity-50"
                >
                  {resetLoading ? 'Sending reset link...' : 'Forgot password?'}
                </button>
              </div>
            </div>

            <ButtonEnhanced type="submit" variant="primary" size="lg" fullWidth isLoading={loading}>
              {loading ? 'Signing in...' : 'Sign In'}
            </ButtonEnhanced>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-muted-foreground">
              Don't have an account?{' '}
              <Link to="/signup" className="text-primary hover:underline font-medium">
                Sign up
              </Link>
            </p>
          </div>

          {!isSupabaseConfigured && (
            <div className="mt-6 rounded-2xl border border-warning/35 bg-warning/10 p-4 space-y-3 text-left">
              <div className="flex items-start gap-2 text-foreground text-xs leading-relaxed">
                <Info size={16} className="text-warning shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Demo accounts</p>
                  <p className="text-muted-foreground">
                    Sample local accounts for trying SmartPrescription before adding Supabase keys.
                  </p>
                </div>
              </div>
              <div className="space-y-1 text-xs font-mono text-foreground bg-background border border-border rounded-[10px] p-2.5">
                <p>Patient: {DEMO_ACCOUNTS.patient.email} / {DEMO_ACCOUNTS.patient.password}</p>
                <p>Caregiver: {DEMO_ACCOUNTS.caregiver.email} / {DEMO_ACCOUNTS.caregiver.password}</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <ButtonEnhanced
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEmail(DEMO_ACCOUNTS.patient.email);
                    setPassword(DEMO_ACCOUNTS.patient.password);
                    setErrors({});
                  }}
                >
                  Fill Patient
                </ButtonEnhanced>
                <ButtonEnhanced
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEmail(DEMO_ACCOUNTS.caregiver.email);
                    setPassword(DEMO_ACCOUNTS.caregiver.password);
                    setErrors({});
                  }}
                >
                  Fill Caregiver
                </ButtonEnhanced>
              </div>
            </div>
          )}
        </CardEnhanced>
      </div>
    </div>
  );
};

export default Login;
