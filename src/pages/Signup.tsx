import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ButtonEnhanced } from '@/components/ui/button-enhanced';
import { InputEnhanced } from '@/components/ui/input-enhanced';
import { CardEnhanced } from '@/components/ui/card-enhanced';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useStore } from '@/store/useStore';
import { authService } from '@/services/api/auth-service';
import { Pill, ArrowLeft, User as UserIcon, Users, Mail, Lock, Check, X } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/types';

export const Signup = () => {
  const navigate = useNavigate();
  const { login } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<UserRole>('PATIENT');
  const [loading, setLoading] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [errors, setErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});

  const getPasswordStrength = (pwd: string): { score: number; label: string; color: string } => {
    if (!pwd) return { score: 0, label: '', color: '' };

    let score = 0;
    if (pwd.length >= 6) score++;
    if (pwd.length >= 10) score++;
    if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) score++;
    if (/\d/.test(pwd)) score++;
    if (/[^a-zA-Z0-9]/.test(pwd)) score++;

    if (score <= 1) return { score: 1, label: 'Weak', color: 'bg-destructive' };
    if (score <= 3) return { score: 2, label: 'Fair', color: 'bg-warning' };
    if (score <= 4) return { score: 3, label: 'Good', color: 'bg-primary' };
    return { score: 4, label: 'Strong', color: 'bg-success' };
  };

  const passwordStrength = getPasswordStrength(password);

  const validateForm = () => {
    const newErrors: {
      name?: string;
      email?: string;
      password?: string;
      confirmPassword?: string;
    } = {};

    if (!name.trim()) {
      newErrors.name = 'Name is required';
    } else if (name.trim().length < 2) {
      newErrors.name = 'Name must be at least 2 characters';
    }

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

    if (!confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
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
      const response = await authService.signup({
        email: email.trim(),
        password,
        name: name.trim(),
        role,
      });

      if (response.requiresEmailConfirmation || !response.user) {
        setConfirmationSent(true);
        toast.success('Account created! Please check your email to confirm your account.');
        return;
      }

      await login(response.user);
      toast.success(`Welcome, ${response.user.name}! Your account has been created.`);
      navigate('/dashboard');
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Something went wrong. Please try again.';
      console.error('Signup error:', error);
      toast.error(message);
      if (message.toLowerCase().includes('email') || message.toLowerCase().includes('already')) {
        setErrors({ email: message });
      }
    } finally {
      setLoading(false);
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
            <h1 className="text-2xl font-bold text-foreground mb-1">Create account</h1>
            <p className="text-sm text-muted-foreground">
              Start managing your medications with SmartPrescription
            </p>
          </div>

          {confirmationSent ? (
            <div className="text-center space-y-4 py-4">
              <div className="w-12 h-12 rounded-2xl bg-success/15 text-success flex items-center justify-center mx-auto">
                <Mail size={24} aria-hidden="true" />
              </div>
              <h2 className="text-xl font-semibold text-foreground">Check your email</h2>
              <p className="text-sm text-muted-foreground">
                We sent a confirmation link to{' '}
                <span className="text-foreground font-medium">{email}</span>. Confirm your email
                address, then sign in.
              </p>
              <Link to="/login">
                <ButtonEnhanced variant="primary" fullWidth>
                  Go to Sign In
                </ButtonEnhanced>
              </Link>
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
              {/* Role Selection */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-foreground">
                  I am a... <span className="text-destructive">*</span>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRole('PATIENT')}
                    aria-pressed={role === 'PATIENT'}
                    className={cn(
                      'p-3.5 rounded-[12px] border text-left transition-colors duration-150',
                      role === 'PATIENT'
                        ? 'border-primary bg-accent'
                        : 'border-border bg-background hover:border-primary/40'
                    )}
                  >
                    <div className="w-9 h-9 rounded-[10px] bg-primary/15 text-primary flex items-center justify-center mb-2">
                      <UserIcon size={18} aria-hidden="true" />
                    </div>
                    <p className="font-semibold text-foreground text-sm">Patient</p>
                    <p className="text-xs text-muted-foreground">I manage my own medications</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('CAREGIVER')}
                    aria-pressed={role === 'CAREGIVER'}
                    className={cn(
                      'p-3.5 rounded-[12px] border text-left transition-colors duration-150',
                      role === 'CAREGIVER'
                        ? 'border-primary bg-accent'
                        : 'border-border bg-background hover:border-primary/40'
                    )}
                  >
                    <div className="w-9 h-9 rounded-[10px] bg-primary/15 text-primary flex items-center justify-center mb-2">
                      <Users size={18} aria-hidden="true" />
                    </div>
                    <p className="font-semibold text-foreground text-sm">Caregiver</p>
                    <p className="text-xs text-muted-foreground">I help others with their meds</p>
                  </button>
                </div>
              </div>

              <InputEnhanced
                label="Full Name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors({ ...errors, name: undefined });
                }}
                placeholder="John Doe"
                leftIcon={<UserIcon size={18} />}
                error={errors.name}
                required
              />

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

              <div>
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
                  helperText="At least 6 characters"
                  required
                />

                {password && (
                  <div className="mt-2.5 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Password strength:</span>
                      <span className="font-medium text-foreground">{passwordStrength.label}</span>
                    </div>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4].map((level) => (
                        <div
                          key={level}
                          className={cn(
                            'h-1.5 flex-1 rounded-full transition-colors duration-150',
                            level <= passwordStrength.score ? passwordStrength.color : 'bg-muted'
                          )}
                        />
                      ))}
                    </div>
                    <div className="space-y-1 text-xs">
                      <div
                        className={cn(
                          'flex items-center gap-1',
                          password.length >= 6 ? 'text-success' : 'text-muted-foreground'
                        )}
                      >
                        {password.length >= 6 ? <Check size={13} /> : <X size={13} />}
                        <span>At least 6 characters</span>
                      </div>
                      <div
                        className={cn(
                          'flex items-center gap-1',
                          /[a-z]/.test(password) && /[A-Z]/.test(password)
                            ? 'text-success'
                            : 'text-muted-foreground'
                        )}
                      >
                        {/[a-z]/.test(password) && /[A-Z]/.test(password) ? (
                          <Check size={13} />
                        ) : (
                          <X size={13} />
                        )}
                        <span>Upper and lowercase letters</span>
                      </div>
                      <div
                        className={cn(
                          'flex items-center gap-1',
                          /\d/.test(password) ? 'text-success' : 'text-muted-foreground'
                        )}
                      >
                        {/\d/.test(password) ? <Check size={13} /> : <X size={13} />}
                        <span>At least one number</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <InputEnhanced
                label="Confirm Password"
                type="password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (errors.confirmPassword)
                    setErrors({ ...errors, confirmPassword: undefined });
                }}
                placeholder="••••••••"
                leftIcon={<Lock size={18} />}
                error={errors.confirmPassword}
                helperText="Re-enter your password"
                required
              />

              <ButtonEnhanced type="submit" variant="primary" size="lg" fullWidth isLoading={loading}>
                {loading ? 'Creating account...' : 'Create Account'}
              </ButtonEnhanced>
            </form>
          )}

          <div className="mt-6 text-center">
            <p className="text-sm text-muted-foreground">
              Already have an account?{' '}
              <Link to="/login" className="text-primary hover:underline font-medium">
                Sign in
              </Link>
            </p>
          </div>
        </CardEnhanced>
      </div>
    </div>
  );
};

export default Signup;
