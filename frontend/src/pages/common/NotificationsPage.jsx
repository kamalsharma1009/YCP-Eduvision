import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { api } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/shared/EmptyState';
import { formatDateTime } from '../../lib/utils';

export function NotificationsPage() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.get('/notifications'),
  });

  const markAllMutation = useMutation({
    mutationFn: () => api.patch('/notifications/read-all', {}),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markOneMutation = useMutation({
    mutationFn: (id) => api.patch(`/notifications/${id}/read`, {}),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const notifications = data?.notifications || [];

  return (
    <AppShell>
      <div className="max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-serif text-3xl font-semibold">Notification Center</h1>
            <p className="text-sm text-muted mt-1">Updates on evaluations, exams, and campus announcements.</p>
          </div>
          {notifications.some((n) => !n.isRead) && (
            <Button variant="secondary" size="sm" onClick={() => markAllMutation.mutate()}>
              <CheckCheck className="h-4 w-4" /> Mark all read
            </Button>
          )}
        </div>

        {isLoading ? (
          <p className="text-sm text-muted">Loading notifications...</p>
        ) : notifications.length === 0 ? (
          <EmptyState icon={Bell} title="You're all caught up" description="No notifications at the moment." />
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => (
              <Card key={n.id} className={!n.isRead ? 'border-charcoal/25 bg-mint/20' : ''}>
                <CardContent className="p-5 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-sm">{n.title}</h3>
                      {!n.isRead && <Badge variant="mint">New</Badge>}
                    </div>
                    <p className="text-sm text-muted">{n.message}</p>
                    <p className="text-xs text-muted/80">{formatDateTime(n.createdAt)}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {n.link && (
                      <Link to={n.link}>
                        <Button size="sm" variant="outline">Open</Button>
                      </Link>
                    )}
                    {!n.isRead && (
                      <Button size="sm" variant="ghost" onClick={() => markOneMutation.mutate(n.id)}>
                        Mark read
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
