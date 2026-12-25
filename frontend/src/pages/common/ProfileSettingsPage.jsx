import { useState } from 'react';
import { AppShell } from '../../components/layout/AppShell';
import { useAuth } from '../../lib/auth';
import { api } from '../../lib/api';
import { Card, CardContent, CardHeader } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { useToast } from '../../components/ui/Toast';

export function ProfileSettingsPage() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch('/auth/me', {
        fullName,
        phone: phone || null,
        avatarUrl: avatarUrl || null,
      });
      await refreshUser();
      toast({ title: 'Profile updated', type: 'success' });
    } catch (err) {
      toast({ title: 'Update failed', message: err.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-2xl space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-semibold">Profile &amp; Settings</h1>
          <p className="text-sm text-muted mt-1">Manage your YCP EduVision account details and preferences.</p>
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center gap-4">
            <img
              src={user?.avatarUrl || `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(user?.fullName || 'U')}`}
              alt={user?.fullName}
              className="h-16 w-16 rounded-full object-cover border-2 border-stone"
            />
            <div>
              <h2 className="font-serif text-xl font-semibold">{user?.fullName}</h2>
              <p className="text-sm text-muted">{user?.email}</p>
              <div className="flex gap-2 mt-1.5">
                <Badge variant="mint">{user?.role}</Badge>
                {user?.studentProfile && <Badge variant="lavender">{user.studentProfile.rollNumber}</Badge>}
                {user?.teacherProfile && <Badge variant="peach">{user.teacherProfile.employeeId}</Badge>}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4 pt-3">
              <Input label="Full Name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
              <Input label="Phone Number" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" />
              <Input label="Avatar URL" value={avatarUrl} onChange={(e) => setAvatarUrl(e.target.value)} placeholder="https://..." />
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </form>

            <div className="mt-6 pt-5 border-t border-charcoal/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">Appearance</p>
                <p className="text-xs text-muted">Choose Light, Dark, or match your system preference.</p>
              </div>
              <ThemeToggle />
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
