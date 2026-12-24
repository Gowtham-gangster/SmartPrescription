import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ButtonEnhanced } from '@/components/ui/button-enhanced';
import { InputEnhanced } from '@/components/ui/input-enhanced';
import { CardEnhanced } from '@/components/ui/card-enhanced';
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
    <div className="min-h-screen bg-background-primary flex flex-col">
      <header className="p-4">
        <Link to="/login" className="inline-flex items-center gap-2 text-gray-400 hover:text-white transition-colors">
          <ArrowLeft size={20} />
          Back to sign in
        </Link>
      </header>

      <div className="flex-1 flex items-center justify-center p-4">
        <CardEnhanced variant="glass" padding="lg" className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-r from-violet-600 to-magenta-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-glow">
              <Pill className="text-white" size={32} />
            </div>
            <h1 className="text-3xl font-bold text-white mb-2">Reset Password</h1>
            <p className="text-gray-400">Choose a new password for your account</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <InputEnhanced
              label="New Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              leftIcon={<Lock size={20} />}
              helperText="At least 6 characters"
              required
            />

            <InputEnhanced
              label="Confirm New Password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              leftIcon={<Lock size={20} />}
              error={error}
              required
            />

            <ButtonEnhanced
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              isLoading={loading}
            >
              {loading ? 'Updating...' : 'Update Password'}
            </ButtonEnhanced>
          </form>
        </CardEnhanced>
      </div>
    </div>
  );
};

export default ResetPassword;
