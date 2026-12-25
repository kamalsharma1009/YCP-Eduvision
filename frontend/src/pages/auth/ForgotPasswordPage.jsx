import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { Logo } from '../../components/layout/Logo';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await api.post('/auth/forgot-password', { email });
      setResult(data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-ivory flex flex-col justify-center items-center p-6">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center"><Logo /></div>
          <h1 className="font-serif text-3xl font-semibold pt-2">Reset your password</h1>
        </div>
        <form onSubmit={handleSubmit} className="rounded-3xl bg-white border border-charcoal/10 p-7 shadow-card space-y-4">
          <Input
            label="Registered Email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@ycpeduvision.edu"
          />
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Sending...' : 'Request Reset Link'}
          </Button>
          {result && (
            <div className="rounded-2xl bg-mint/60 p-4 text-xs space-y-1">
              <p className="font-medium">{result.message}</p>
              {result.devResetToken && (
                <p className="font-mono break-all pt-1">
                  Dev Token: {result.devResetToken} —{' '}
                  <Link to={`/reset-password?token=${result.devResetToken}`} className="underline font-semibold">
                    Reset Now
                  </Link>
                </p>
              )}
            </div>
          )}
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
