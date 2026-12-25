import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { Logo } from '../../components/layout/Logo';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { useToast } from '../../components/ui/Toast';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      toast({ title: `Welcome back, ${user.fullName}`, type: 'success' });
      if (user.role === 'ADMIN') navigate('/admin/dashboard');
      else if (user.role === 'TEACHER') navigate('/teacher/dashboard');
      else navigate('/student/dashboard');
    } catch (err) {
      setError(err.message || 'Sign in failed');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('Password@123');
  };

  return (
    <div className="min-h-screen bg-mesh-animated flex flex-col justify-center items-center p-6 relative">
      <div className="absolute top-5 right-5">
        <ThemeToggle compact />
      </div>
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <Logo />
          </div>
          <h1 className="font-serif text-3xl font-semibold pt-2">Sign in to your account</h1>
          <p className="text-sm text-muted">Access your courses, AI evaluations, coding exams &amp; marketplace</p>
        </div>

        <form onSubmit={handleSubmit} className="rounded-3xl bg-white border border-charcoal/10 p-7 shadow-card space-y-4">
          {error && (
            <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-700">
              {error}
            </div>
          )}

          <Input
            label="Institutional Email"
            type="email"
            required
            placeholder="you@ycpeduvision.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <div className="relative">
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-[30px] text-muted hover:text-charcoal"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          <div className="flex justify-end">
            <Link to="/forgot-password" className="text-xs font-medium text-muted hover:text-charcoal">
              Forgot password?
            </Link>
          </div>

          <Button type="submit" className="w-full" size="lg" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Sign In'}
          </Button>

          <p className="text-center text-xs text-muted pt-2">
            New to YCP EduVision?{' '}
            <Link to="/register" className="font-semibold text-charcoal hover:underline">
              Create an account
            </Link>
          </p>
        </form>

        {/* Local Dev Demo Quick-Fill */}
        <div className="rounded-2xl bg-stone/80 border border-charcoal/10 p-4 space-y-2">
          <p className="text-xs font-semibold text-charcoal">Local Development Demo Accounts (Password@123)</p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="mint" onClick={() => fillDemo('student@ycpeduvision.edu')}>
              Student Demo
            </Button>
            <Button size="sm" variant="lavender" onClick={() => fillDemo('teacher@ycpeduvision.edu')}>
              Teacher Demo
            </Button>
            <Button size="sm" variant="secondary" onClick={() => fillDemo('admin@ycpeduvision.edu')}>
              Admin Demo
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
