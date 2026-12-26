import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, Code2, FileCheck2, Users, Plus, ArrowRight, CheckCircle2 } from 'lucide-react';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { AppShell } from '../../components/layout/AppShell';
import { useAuth } from '../../lib/auth';
import { api } from '../../lib/api';
import { getGreeting, formatDateTime } from '../../lib/utils';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { StatCard } from '../../components/ui/StatCard';
import { DashboardSkeleton } from '../../components/ui/Skeleton';

export function TeacherDashboard() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ['teacher-dashboard'],
    queryFn: () => api.get('/college/dashboard/teacher'),
  });

  const { data: assignData } = useQuery({
    queryKey: ['teacher-assignments-summary'],
    queryFn: () => api.get('/assignments'),
  });

  const { data: assignSubsData } = useQuery({
    queryKey: ['teacher-assignment-subs-summary'],
    queryFn: () => api.get('/assignments/submissions'),
  });

  const reviewActivity = data?.reviewActivity || [];
  const assignments = assignData?.assignments || [];
  const assignmentSubmissions = assignSubsData?.submissions || [];
  const pendingAssignmentSubs = assignmentSubmissions.filter(
    (s) => !s.teacherEvaluation?.isPublished
  );

  const rightPanel = (
    <>
      <div className="flex flex-col items-center text-center pt-1">
        <img
          src={user?.avatarUrl || `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(user?.fullName || 'T')}`}
          alt={user?.fullName}
          className="h-20 w-20 rounded-full object-cover border-4 border-white shadow-soft"
        />
        <h2 className="text-lg font-bold mt-3">{user?.fullName}</h2>
        <p className="text-xs text-muted">{user?.teacherProfile?.designation || 'Faculty Evaluator'}</p>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl bg-white p-3.5 text-center border border-borderlight">
          <p className="font-bold text-xl tabular-nums">{assignments.length}</p>
          <p className="text-xs text-muted">Assignments</p>
        </div>
        <div className="rounded-2xl bg-white p-3.5 text-center border border-borderlight">
          <p className="font-bold text-xl tabular-nums">{pendingAssignmentSubs.length}</p>
          <p className="text-xs text-muted">To Grade</p>
        </div>
      </div>

      <div className="rounded-2xl bg-white p-4 border border-borderlight">
        <p className="text-xs font-semibold text-charcoal mb-2">7-Day Evaluation Activity</p>
        <div className="h-36">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={reviewActivity}>
              <XAxis dataKey="day" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip />
              <Bar dataKey="count" fill="#BCA7FF" radius={[8, 8, 8, 8]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </>
  );

  if (isLoading) {
    return (
      <AppShell>
        <DashboardSkeleton />
      </AppShell>
    );
  }

  return (
    <AppShell rightPanel={rightPanel}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {getGreeting()}, {user?.fullName?.split(' ')[0]} 👋
          </h1>
          <p className="text-sm text-muted mt-1">
            Manage assignments, inspect handwritten submissions with AI assistance, and run coding exams.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/teacher/assignments/new">
            <Button size="sm" className="bg-[#171717] text-[#D8FF50] hover:bg-[#171717]/90">
              <Plus className="h-4 w-4" /> Create Assignment
            </Button>
          </Link>
          <Link to="/teacher/assignments/review">
            <Button variant="outline" size="sm">
              <FileCheck2 className="h-4 w-4" /> Evaluation Workspace
            </Button>
          </Link>
          <Link to="/teacher/coding-exams">
            <Button variant="outline" size="sm">
              <Code2 className="h-4 w-4" /> Coding Lab
            </Button>
          </Link>
        </div>
      </div>

      {/* Overview Pastel Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          tone="mint"
          icon={BookOpen}
          label="Assigned Subjects"
          value={data?.stats?.assignedSubjects ?? 0}
        />
        <StatCard
          tone="sky"
          icon={Users}
          label="Total Students"
          value={data?.stats?.totalStudents ?? 0}
        />
        <StatCard
          tone="purple"
          icon={FileCheck2}
          label="Pending Evaluations"
          value={pendingAssignmentSubs.length}
          hint="Requires teacher approval"
        />
        <StatCard
          tone="yellow"
          icon={Code2}
          label="Coding Exams"
          value={data?.stats?.upcomingExamsCount ?? 0}
        />
      </div>

      {/* Assignment Evaluation Queue */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Recent Assignment Submissions</h2>
          <Link to="/teacher/assignments/review" className="text-xs font-semibold text-muted hover:text-charcoal">
            Open Full Workspace
          </Link>
        </div>

        {assignmentSubmissions.length === 0 ? (
          <Card className="border-borderlight">
            <CardContent className="p-6 text-sm text-muted">No assignment submissions yet.</CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {assignmentSubmissions.slice(0, 5).map((sub) => (
              <Card key={sub.id} className="border-borderlight hover:shadow-soft transition">
                <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="mint">{sub.assignment?.subject?.code}</Badge>
                      <span className="font-bold text-sm">{sub.student?.fullName}</span>
                      <Badge variant="lavender">
                        {sub.handwritingVerification?.classification?.replace(/_/g, ' ') || 'UNVERIFIED'}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted">
                      {sub.assignment?.title} • Submitted {formatDateTime(sub.submittedAt)}
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right text-xs">
                      <p className="text-muted">AI Suggestion</p>
                      <p className="font-bold text-sm tabular-nums">
                        {sub.aiSuggestion?.suggestedMarks ?? '—'} / {sub.assignment?.maxMarks}
                      </p>
                    </div>
                    <div className="text-right text-xs">
                      <p className="text-muted">Final Grade</p>
                      <p className="font-bold text-sm tabular-nums text-emerald-700">
                        {sub.teacherEvaluation?.isPublished ? (
                          <span className="inline-flex items-center gap-1">
                            <CheckCircle2 className="h-3.5 w-3.5" /> {sub.teacherEvaluation.awardedMarks}
                          </span>
                        ) : (
                          'Pending'
                        )}
                      </p>
                    </div>
                    <Link to="/teacher/assignments/review">
                      <Button size="sm" variant="outline">
                        Grade <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </AppShell>
  );
}
