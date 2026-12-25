import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, Code2, FileCheck2, Users, Plus, ArrowRight } from 'lucide-react';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { AppShell } from '../../components/layout/AppShell';
import { useAuth } from '../../lib/auth';
import { api } from '../../lib/api';
import { getGreeting } from '../../lib/utils';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { DashboardSkeleton } from '../../components/ui/Skeleton';

export function TeacherDashboard() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ['teacher-dashboard'],
    queryFn: () => api.get('/college/dashboard/teacher'),
  });

  const reviewActivity = data?.reviewActivity || [];

  const rightPanel = (
    <>
      <div className="flex flex-col items-center text-center pt-2">
        <img
          src={user?.avatarUrl || `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(user?.fullName || 'T')}`}
          alt={user?.fullName}
          className="h-20 w-20 rounded-full object-cover border-4 border-white shadow-soft"
        />
        <h2 className="font-serif text-xl font-semibold mt-3">{user?.fullName}</h2>
        <p className="text-xs text-muted">{user?.teacherProfile?.designation || 'Faculty Evaluator'}</p>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl bg-white p-3.5 text-center border border-charcoal/[0.06]">
          <p className="font-semibold text-xl">{data?.stats?.assignedSubjects ?? 0}</p>
          <p className="text-xs text-muted">Subjects</p>
        </div>
        <div className="rounded-2xl bg-white p-3.5 text-center border border-charcoal/[0.06]">
          <p className="font-semibold text-xl">{data?.stats?.pendingReviewsCount ?? 0}</p>
          <p className="text-xs text-muted">Pending Reviews</p>
        </div>
      </div>

      <div className="rounded-2xl bg-white p-4 border border-charcoal/[0.06]">
        <p className="text-xs text-muted mb-2">Weekly Evaluations Reviewed</p>
        <div className="h-36">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={reviewActivity}>
              <XAxis dataKey="day" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip />
              <Bar dataKey="count" fill="#B8DCCB" radius={[8, 8, 8, 8]} />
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
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold">
            {getGreeting()}, {user?.fullName?.split(' ')[0]} 👋
          </h1>
          <p className="text-sm text-muted mt-1">Manage your classes, review AI-assisted answer sheets, and publish coding exams.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/teacher/assignments/new">
            <Button variant="outline" size="sm">
              <Plus className="h-4 w-4" /> New Assignment
            </Button>
          </Link>
          <Link to="/teacher/assignments/review">
            <Button variant="outline" size="sm">
              <FileCheck2 className="h-4 w-4" /> Review Submissions
            </Button>
          </Link>
          <Link to="/teacher/coding-exams">
            <Button size="sm">
              <Code2 className="h-4 w-4" /> Coding Exams
            </Button>
          </Link>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-mint/50">
          <CardContent className="p-5">
            <BookOpen className="h-5 w-5 mb-2" />
            <p className="font-serif text-2xl font-semibold">{data?.stats?.assignedSubjects ?? 0}</p>
            <p className="text-xs text-muted">Assigned Subjects</p>
          </CardContent>
        </Card>
        <Card className="bg-lavender/60">
          <CardContent className="p-5">
            <Users className="h-5 w-5 mb-2" />
            <p className="font-serif text-2xl font-semibold">{data?.stats?.totalStudents ?? 0}</p>
            <p className="text-xs text-muted">Enrolled Students</p>
          </CardContent>
        </Card>
        <Card className="bg-peach/60">
          <CardContent className="p-5">
            <FileCheck2 className="h-5 w-5 mb-2" />
            <p className="font-serif text-2xl font-semibold">{data?.stats?.pendingReviewsCount ?? 0}</p>
            <p className="text-xs text-muted">Pending AI Reviews</p>
          </CardContent>
        </Card>
        <Card className="bg-butter/60">
          <CardContent className="p-5">
            <Code2 className="h-5 w-5 mb-2" />
            <p className="font-serif text-2xl font-semibold">{data?.stats?.upcomingExamsCount ?? 0}</p>
            <p className="text-xs text-muted">Coding Exams</p>
          </CardContent>
        </Card>
      </div>

      {/* Pending AI Evaluation Reviews */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl font-semibold">Pending AI Answer Evaluations</h2>
          <Link to="/teacher/reviews" className="text-xs font-semibold text-muted hover:text-charcoal">
            Open Review Queue
          </Link>
        </div>
        {data?.pendingReviews?.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-sm text-muted">All student submissions have been reviewed.</CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {data.pendingReviews.slice(0, 4).map((sub) => (
              <Card key={sub.id}>
                <CardContent className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="mint">{sub.assessment.subject.code}</Badge>
                      <span className="font-semibold text-sm">{sub.student.fullName}</span>
                    </div>
                    <p className="text-xs text-muted mt-1">{sub.assessment.title}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-semibold">
                      AI Suggested: {sub.aiEvaluation?.suggestedMarks ?? '—'}
                    </span>
                    <Link to="/teacher/reviews">
                      <Button size="sm" variant="outline">
                        Review <ArrowRight className="h-3.5 w-3.5" />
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
