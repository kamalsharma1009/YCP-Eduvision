import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Calendar, CheckCircle2, Clock, FileText, ArrowRight, UploadCloud } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { api } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/shared/EmptyState';
import { formatDateTime } from '../../lib/utils';

const STATUS_BADGE = {
  NOT_SUBMITTED: { label: 'Not Submitted', variant: 'default' },
  SUBMITTED: { label: 'Submitted', variant: 'lavender' },
  PROCESSING: { label: 'Processing', variant: 'lavender' },
  HANDWRITING_REVIEW_REQUIRED: { label: 'Needs Teacher Check', variant: 'butter' },
  PENDING_TEACHER_REVIEW: { label: 'Pending Evaluation', variant: 'butter' },
  LATE_SUBMISSION: { label: 'Late • Pending Review', variant: 'warning' },
  TEACHER_REVIEWED: { label: 'Reviewed (Draft)', variant: 'mint' },
  PUBLISHED_RESULT: { label: 'Graded & Published', variant: 'success' },
  RESUBMISSION_REQUESTED: { label: 'Resubmission Requested', variant: 'danger' },
  REJECTED: { label: 'Rejected', variant: 'danger' },
  PROCESSING_FAILED: { label: 'Processing Failed', variant: 'danger' },
};

export function StudentAssignmentsPage() {
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('ALL');

  const { data, isLoading } = useQuery({
    queryKey: ['student-assignments', search],
    queryFn: () => api.get(`/assignments?search=${encodeURIComponent(search)}`),
  });

  const assignments = data?.assignments || [];

  const filtered = assignments.filter((a) => {
    const latest = a.submissions?.[0];
    const st = latest?.status || 'NOT_SUBMITTED';
    if (tab === 'PENDING') return st === 'NOT_SUBMITTED' || st === 'RESUBMISSION_REQUESTED';
    if (tab === 'SUBMITTED') return st !== 'NOT_SUBMITTED' && st !== 'PUBLISHED_RESULT';
    if (tab === 'RESULTS') return st === 'PUBLISHED_RESULT';
    return true;
  });

  return (
    <AppShell
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search assignments by title or instructions..."
    >
      <div className="w-full space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold">Assignments</h1>
            <p className="text-sm text-muted mt-1">
              Complete handwritten assignments offline, upload scanned pages, and view published teacher evaluations.
            </p>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {[
              { id: 'ALL', label: 'All Assignments' },
              { id: 'PENDING', label: 'To Submit' },
              { id: 'SUBMITTED', label: 'My Submissions' },
              { id: 'RESULTS', label: 'Results & Feedback' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`shrink-0 rounded-2xl px-4 py-1.5 text-xs font-semibold border transition ${
                  tab === t.id ? 'bg-charcoal text-ivory border-charcoal' : 'bg-white border-charcoal/10 hover:bg-stone'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <p className="text-sm text-muted">Loading assignments...</p>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No assignments in this view"
            description="Check another tab or wait for your instructor to publish an assignment."
          />
        ) : (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filtered.map((a) => {
              const latest = a.submissions?.[0];
              const statusKey = latest?.status || 'NOT_SUBMITTED';
              const badgeInfo = STATUS_BADGE[statusKey] || STATUS_BADGE.NOT_SUBMITTED;
              const isOverdue = new Date() > new Date(a.dueDate);
              const publishedGrade = latest?.teacherEvaluation?.isPublished
                ? latest.teacherEvaluation.awardedMarks
                : null;

              return (
                <Card key={a.id} className="flex flex-col justify-between hover:shadow-card transition-shadow">
                  <div>
                    <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-2">
                      <Badge variant="mint">{a.subject?.code}</Badge>
                      <Badge variant={badgeInfo.variant}>{badgeInfo.label}</Badge>
                    </div>
                    <CardContent className="px-5 pb-4 space-y-3">
                      <div>
                        <h2 className="font-serif text-xl font-semibold leading-snug">{a.title}</h2>
                        <p className="text-xs text-muted mt-1">
                          {a.teacherProfile?.user?.fullName} • {a.subject?.name}
                        </p>
                      </div>
                      <p className="text-xs text-charcoal/80 line-clamp-2">{a.description || a.instructions}</p>

                      <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-muted">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          Due: {formatDateTime(a.dueDate)}
                        </span>
                        {isOverdue && statusKey === 'NOT_SUBMITTED' && (
                          <Badge variant="warning">Past Due</Badge>
                        )}
                      </div>
                    </CardContent>
                  </div>

                  <div className="px-5 py-4 border-t border-charcoal/[0.06] bg-stone/30 rounded-b-3xl flex items-center justify-between">
                    <div>
                      {publishedGrade !== null ? (
                        <span className="text-sm font-semibold text-emerald-700 flex items-center gap-1">
                          <CheckCircle2 className="h-4 w-4" /> {publishedGrade} / {a.maxMarks}
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-muted flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" /> Max Marks: {a.maxMarks}
                        </span>
                      )}
                    </div>
                    <Link to={`/assignments/${a.id}`}>
                      <Button size="sm" variant={statusKey === 'NOT_SUBMITTED' ? 'primary' : 'outline'}>
                        {statusKey === 'NOT_SUBMITTED' || statusKey === 'RESUBMISSION_REQUESTED' ? (
                          <>
                            <UploadCloud className="h-4 w-4" /> Submit
                          </>
                        ) : (
                          <>
                            View <ArrowRight className="h-3.5 w-3.5" />
                          </>
                        )}
                      </Button>
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
