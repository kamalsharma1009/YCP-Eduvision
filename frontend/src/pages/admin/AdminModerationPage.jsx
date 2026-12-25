import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ShieldCheck } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { api } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/shared/EmptyState';
import { useToast } from '../../components/ui/Toast';
import { formatDateTime } from '../../lib/utils';

export function AdminModerationPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-reports'],
    queryFn: () => api.get('/admin/reports'),
  });

  const resolveMutation = useMutation({
    mutationFn: ({ id, status, removeListing }) =>
      api.patch(`/admin/reports/${id}`, { status, removeListing }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
      toast({ title: 'Report updated', type: 'success' });
    },
    onError: (err) => toast({ title: 'Failed', message: err.message, type: 'error' }),
  });

  const reports = data?.reports || [];

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-semibold">Marketplace Moderation</h1>
          <p className="text-sm text-muted mt-1">Review student-reported listings and take moderation action.</p>
        </div>

        {isLoading ? (
          <p className="text-sm text-muted">Loading reports...</p>
        ) : reports.length === 0 ? (
          <EmptyState icon={ShieldCheck} title="No reported listings" description="The student marketplace is clean." />
        ) : (
          <div className="space-y-3">
            {reports.map((r) => (
              <Card key={r.id}>
                <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant={r.status === 'OPEN' ? 'warning' : 'mint'}>{r.status}</Badge>
                      <span className="font-semibold text-sm">{r.listing?.title}</span>
                    </div>
                    <p className="text-xs text-charcoal/80">Reason: {r.reason}</p>
                    {r.details && <p className="text-xs text-muted">{r.details}</p>}
                    <p className="text-[11px] text-muted">
                      Reported by {r.reporter?.fullName} • {formatDateTime(r.createdAt)}
                    </p>
                  </div>
                  {r.status === 'OPEN' && (
                    <div className="flex gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => resolveMutation.mutate({ id: r.id, status: 'DISMISSED', removeListing: false })}
                      >
                        Dismiss
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => resolveMutation.mutate({ id: r.id, status: 'ACTION_TAKEN', removeListing: true })}
                      >
                        Remove Listing
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
