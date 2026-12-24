import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ButtonEnhanced } from '@/components/ui/button-enhanced';
import { InputEnhanced } from '@/components/ui/input-enhanced';
import { CardEnhanced } from '@/components/ui/card-enhanced';
import { ThemeToggle } from '@/components/ThemeToggle';
import { authService } from '@/services/api/auth-service';
import { ArrowLeft, Lock, Pill } from 'lucide-react';
import { toast } from 'sonner';

export const ResetPassword = () => {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(undefined);

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      await authService.updatePassword(password);
      toast.success('Password updated successfully. You can now continue.');
      navigate('/dashboard');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update password';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="p-4 flex items-center justify-between">
        <Link
          to="/login"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft size={18} aria-hidden="true" />
          Back to sign in
        </Link>
        <ThemeToggle compact />
      </header>

      <div className="flex-1 flex items-center justify-center p-4">
        <CardEnhanced variant="default" padding="lg" className="w-full max-w-md">
          <div className="text-center mb-6">
            <div className="w-12 h-12 bg-primary text-primary-foreground rounded-[12px] flex items-center justify-center mx-auto mb-4">
              <Pill size={24} aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-bold text-foreground mb-1">Reset password</h1>
            <p className="text-sm text-muted-foreground">Choose a new password for your account</p>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
            <InputEnhanced
              label="New Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              leftIcon={<Lock size={18} />}
              helperText="At least 6 characters"
              required
            />

            <InputEnhanced
              label="Confirm New Password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              leftIcon={<Lock size={18} />}
              error={error}
              required
            />

            <ButtonEnhanced type="submit" variant="primary" size="lg" fullWidth isLoading={loading}>
              {loading ? 'Updating...' : 'Update password'}
            </ButtonEnhanced>
          </form>
        </CardEnhanced>
      </div>
    </div>
  );
};

export default ResetPassword;
