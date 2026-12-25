import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Archive, CheckCircle2, FileText, Plus, Send, Trash2, Users } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { api } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/Dialog';
import { EmptyState } from '../../components/shared/EmptyState';
import { useToast } from '../../components/ui/Toast';
import { formatDateTime } from '../../lib/utils';

export function TeacherAssignmentsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [deleteId, setDeleteId] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['teacher-assignments', statusFilter, search],
    queryFn: () =>
      api.get(`/assignments?status=${statusFilter}&search=${encodeURIComponent(search)}`),
  });

  const publishMutation = useMutation({
    mutationFn: (id) => api.patch(`/assignments/${id}`, { status: 'PUBLISHED' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teacher-assignments'] });
      toast({ title: 'Assignment published to students', type: 'success' });
    },
    onError: (err) => toast({ title: 'Failed', message: err.message, type: 'error' }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/assignments/${id}`),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['teacher-assignments'] });
      setDeleteId(null);
      toast({ title: res.message || 'Assignment removed', type: 'info' });
    },
    onError: (err) => toast({ title: 'Failed', message: err.message, type: 'error' }),
  });

  const assignments = data?.assignments || [];

  return (
    <AppShell
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search assignments..."
    >
      <div className="w-full space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold">Assignment Management</h1>
            <p className="text-sm text-muted mt-1">
              Create, publish, and track handwritten assignments and student submissions.
            </p>
          </div>
          <div className="flex gap-2">
            <Link to="/teacher/assignments/review">
              <Button variant="outline">
                <CheckCircle2 className="h-4 w-4" /> Evaluation Workspace
              </Button>
            </Link>
            <Link to="/teacher/assignments/new">
              <Button>
                <Plus className="h-4 w-4" /> Create Assignment
              </Button>
            </Link>
          </div>
        </div>

        <div className="flex gap-2">
          {['ALL', 'PUBLISHED', 'DRAFT', 'ARCHIVED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`rounded-2xl px-3.5 py-1.5 text-xs font-semibold border transition ${
                statusFilter === st ? 'bg-charcoal text-ivory border-charcoal' : 'bg-white border-charcoal/10'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        {isLoading ? (
          <p className="text-sm text-muted">Loading assignments...</p>
        ) : assignments.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No assignments found"
            description="Create your first assignment with rubric criteria and instructions."
          />
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {assignments.map((a) => (
              <Card key={a.id}>
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="mint">{a.subject?.code}</Badge>
                      <Badge
                        variant={
                          a.status === 'PUBLISHED'
                            ? 'success'
                            : a.status === 'DRAFT'
                            ? 'butter'
                            : 'default'
                        }
                      >
                        {a.status}
                      </Badge>
                    </div>
                    <span className="text-xs font-semibold">{a.maxMarks} Marks</span>
                  </div>

                  <div>
                    <h2 className="font-serif text-xl font-semibold">{a.title}</h2>
                    <p className="text-xs text-muted mt-1 line-clamp-2">{a.description || a.instructions}</p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-charcoal/[0.06] text-xs text-muted">
                    <span>Due: {formatDateTime(a.dueDate)}</span>
                    <span className="flex items-center gap-1 font-medium text-charcoal">
                      <Users className="h-3.5 w-3.5" /> {a._count?.submissions || 0} Submission(s)
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    {a.status === 'DRAFT' && (
                      <Button size="sm" variant="mint" onClick={() => publishMutation.mutate(a.id)}>
                        <Send className="h-3.5 w-3.5" /> Publish
                      </Button>
                    )}
                    <Link to={`/teacher/assignments/review?assignmentId=${a.id}`}>
                      <Button size="sm" variant="outline">Review Submissions</Button>
                    </Link>
                    <button
                      onClick={() => setDeleteId(a.id)}
                      className="p-2 rounded-xl text-muted hover:text-red-600 hover:bg-red-50"
                      title={a._count?.submissions > 0 ? 'Archive assignment' : 'Delete assignment'}
                    >
                      {a._count?.submissions > 0 ? <Archive className="h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
                    </button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <ConfirmDialog
          open={Boolean(deleteId)}
          onClose={() => setDeleteId(null)}
          onConfirm={() => deleteMutation.mutate(deleteId)}
          title="Remove or Archive Assignment?"
          description="Assignments with existing student submissions will be archived; empty drafts will be deleted."
          confirmText="Confirm"
          loading={deleteMutation.isPending}
        />
      </div>
    </AppShell>
  );
}
