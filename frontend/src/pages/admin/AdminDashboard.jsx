import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Users, GraduationCap, BookOpen, ShieldAlert, Code2, ShoppingBag } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { useAuth } from '../../lib/auth';
import { api } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { StatCard } from '../../components/ui/StatCard';
import { ModuleCard } from '../../components/ui/ModuleCard';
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
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Institutional Control Center</h1>
          <p className="text-sm text-muted mt-1">Signed in as {user?.fullName} • Full platform governance &amp; monitoring</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            tone="mint"
            icon={Users}
            label="Total Users"
            value={stats.totalUsers ?? 0}
            hint={`${stats.studentsCount} Students • ${stats.teachersCount} Faculty`}
          />
          <StatCard
            tone="purple"
            icon={BookOpen}
            label="Departments"
            value={stats.departmentsCount ?? 0}
            hint={`${stats.coursesCount} Active Courses`}
          />
          <StatCard
            tone="sky"
            icon={Code2}
            label="Coding & Written"
            value={(stats.codingExamsCount ?? 0) + (stats.assessmentsCount ?? 0)}
            hint={`${stats.codingExamsCount} Coding • ${stats.assessmentsCount} Written`}
          />
          <StatCard
            tone="coral"
            icon={ShieldAlert}
            label="Open Reports"
            value={stats.openReportsCount ?? 0}
            hint={`${stats.activeListingsCount ?? 0} active listings`}
          />
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <ModuleCard
            to="/admin/users"
            icon={Users}
            title="User Management"
            description="Assign roles and manage student/faculty account status."
            accent="mint"
          />
          <ModuleCard
            to="/admin/academics"
            icon={GraduationCap}
            title="Academic Structure"
            description="Manage departments, courses & institutional records."
            accent="purple"
          />
          <ModuleCard
            to="/admin/moderation"
            icon={ShoppingBag}
            title="Marketplace Moderation"
            description="Review reported student listings and resolve flags."
            accent="coral"
          />
        </div>

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Recent Platform Audit Logs</h2>
            <Link to="/admin/audit-logs" className="text-xs font-semibold text-muted hover:text-charcoal">
              View all logs
            </Link>
          </div>
          <Card className="border-borderlight">
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-canvas/60 border-b border-borderlight text-xs uppercase text-muted">
                  <tr>
                    <th className="px-5 py-3">Action</th>
                    <th className="px-5 py-3">Entity</th>
                    <th className="px-5 py-3">Actor</th>
                    <th className="px-5 py-3">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borderlight">
                  {(data?.recentLogs || []).map((log) => (
                    <tr key={log.id} className="hover:bg-canvas/30">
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
