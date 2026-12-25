import { useQuery } from '@tanstack/react-query';
import { AppShell } from '../../components/layout/AppShell';
import { api } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { formatDateTime } from '../../lib/utils';

export function AdminAuditLogsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-audit-logs'],
    queryFn: () => api.get('/admin/audit-logs'),
  });

  const logs = data?.logs || [];

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-semibold">Security &amp; Audit Logs</h1>
          <p className="text-sm text-muted mt-1">Immutable trail of authentication, grading, and moderation actions.</p>
        </div>

        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone/70 border-b border-charcoal/10 text-xs uppercase text-muted">
                <tr>
                  <th className="px-5 py-3">Action</th>
                  <th className="px-5 py-3">Entity</th>
                  <th className="px-5 py-3">Actor</th>
                  <th className="px-5 py-3">IP</th>
                  <th className="px-5 py-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal/[0.06]">
                {isLoading ? (
                  <tr><td colSpan={5} className="px-5 py-6 text-center text-muted">Loading logs...</td></tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log.id}>
                      <td className="px-5 py-3 font-mono text-xs font-semibold">{log.action}</td>
                      <td className="px-5 py-3 text-xs">{log.entityType}</td>
                      <td className="px-5 py-3 text-xs">
                        {log.actor?.fullName || 'System'}{' '}
                        {log.actor?.role && <Badge variant="mint">{log.actor.role}</Badge>}
                      </td>
                      <td className="px-5 py-3 font-mono text-xs text-muted">{log.ipAddress || '—'}</td>
                      <td className="px-5 py-3 text-xs text-muted">{formatDateTime(log.createdAt)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
