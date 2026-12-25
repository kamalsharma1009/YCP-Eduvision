import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Users, GraduationCap, BookOpen, ShieldAlert, FileCheck2, Code2, ShoppingBag } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { useAuth } from '../../lib/auth';
import { api } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { DashboardSkeleton } from '../../components/ui/Skeleton';
import { formatDateTime } from '../../lib/utils';

export function AdminDashboard() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: () => api.get('/admin/overview'),
  });

  if (isLoading) {
    return (
      <AppShell>
        <DashboardSkeleton />
      </AppShell>
    );
  }

  const stats = data?.stats || {};

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold">Institutional Control Center</h1>
          <p className="text-sm text-muted mt-1">Signed in as {user?.fullName} • Full platform governance &amp; monitoring</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="bg-mint/50">
            <CardContent className="p-5">
              <Users className="h-5 w-5 mb-2" />
              <p className="font-serif text-2xl font-semibold">{stats.totalUsers ?? 0}</p>
              <p className="text-xs text-muted">{stats.studentsCount} Students • {stats.teachersCount} Faculty</p>
            </CardContent>
          </Card>
          <Card className="bg-lavender/60">
            <CardContent className="p-5">
              <BookOpen className="h-5 w-5 mb-2" />
              <p className="font-serif text-2xl font-semibold">{stats.departmentsCount ?? 0}</p>
              <p className="text-xs text-muted">Departments • {stats.coursesCount} Courses</p>
            </CardContent>
          </Card>
          <Card className="bg-peach/60">
            <CardContent className="p-5">
              <Code2 className="h-5 w-5 mb-2" />
              <p className="font-serif text-2xl font-semibold">{stats.codingExamsCount ?? 0}</p>
              <p className="text-xs text-muted">Coding Exams • {stats.assessmentsCount} Written</p>
            </CardContent>
          </Card>
          <Card className="bg-butter/60">
            <CardContent className="p-5">
              <ShieldAlert className="h-5 w-5 mb-2" />
              <p className="font-serif text-2xl font-semibold">{stats.openReportsCount ?? 0}</p>
              <p className="text-xs text-muted">Open Marketplace Reports</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <Link to="/admin/users" className="rounded-3xl bg-white border border-charcoal/10 p-5 hover:bg-stone/40 transition">
            <Users className="h-5 w-5 mb-2" />
            <h3 className="font-serif text-lg font-semibold">User Management</h3>
            <p className="text-xs text-muted mt-1">Assign roles and manage account status.</p>
          </Link>
          <Link to="/admin/academics" className="rounded-3xl bg-white border border-charcoal/10 p-5 hover:bg-stone/40 transition">
            <GraduationCap className="h-5 w-5 mb-2" />
            <h3 className="font-serif text-lg font-semibold">Academic Structure</h3>
            <p className="text-xs text-muted mt-1">Departments, courses &amp; institutional notices.</p>
          </Link>
          <Link to="/admin/moderation" className="rounded-3xl bg-white border border-charcoal/10 p-5 hover:bg-stone/40 transition">
            <ShoppingBag className="h-5 w-5 mb-2" />
            <h3 className="font-serif text-lg font-semibold">Marketplace Moderation</h3>
            <p className="text-xs text-muted mt-1">Review reported student listings.</p>
          </Link>
        </div>

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold">Recent Platform Audit Logs</h2>
            <Link to="/admin/audit-logs" className="text-xs font-semibold text-muted hover:text-charcoal">View all logs</Link>
          </div>
          <Card>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-stone/70 border-b border-charcoal/10 text-xs uppercase text-muted">
                  <tr>
                    <th className="px-5 py-3">Action</th>
                    <th className="px-5 py-3">Entity</th>
                    <th className="px-5 py-3">Actor</th>
                    <th className="px-5 py-3">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-charcoal/[0.06]">
                  {(data?.recentLogs || []).map((log) => (
                    <tr key={log.id}>
                      <td className="px-5 py-3 font-mono text-xs font-semibold">{log.action}</td>
                      <td className="px-5 py-3 text-xs">{log.entityType}</td>
                      <td className="px-5 py-3 text-xs">
                        {log.actor?.fullName || 'System'}{' '}
                        {log.actor?.role && <Badge variant="mint">{log.actor.role}</Badge>}
                      </td>
                      <td className="px-5 py-3 text-xs text-muted">{formatDateTime(log.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </section>
      </div>
    </AppShell>
  );
}
