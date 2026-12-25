import { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { api } from '../../lib/api';
import { Logo } from '../../components/layout/Logo';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { useToast } from '../../components/ui/Toast';

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [token, setToken] = useState(params.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token, newPassword });
      toast({ title: 'Password updated', message: 'Please sign in with your new password.', type: 'success' });
      navigate('/login');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-ivory flex flex-col justify-center items-center p-6">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center"><Logo /></div>
          <h1 className="font-serif text-3xl font-semibold pt-2">Set new password</h1>
        </div>
        <form onSubmit={handleSubmit} className="rounded-3xl bg-white border border-charcoal/10 p-7 shadow-card space-y-4">
          {error && <div className="rounded-2xl bg-red-50 p-3 text-xs text-red-700">{error}</div>}
          <Input label="Reset Token" required value={token} onChange={(e) => setToken(e.target.value)} />
          <Input
            label="New Password (min 8 chars)"
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Updating...' : 'Update Password'}
          </Button>
          <div className="text-center">
            <Link to="/login" className="text-xs font-semibold text-charcoal hover:underline">
              Back to Sign In
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
