import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Award,
  BookOpen,
  Code2,
  FileCheck2,
  GraduationCap,
  ShoppingBag,
  Sparkles,
  Trophy,
  BadgeCheck,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { AppShell } from '../../components/layout/AppShell';
import { useAuth } from '../../lib/auth';
import { api } from '../../lib/api';
import { getGreeting, SUBJECT_COLOR_MAP, formatDateTime } from '../../lib/utils';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Card, CardContent } from '../../components/ui/Card';
import { StatCard } from '../../components/ui/StatCard';
import { ModuleCard } from '../../components/ui/ModuleCard';
import { DashboardSkeleton } from '../../components/ui/Skeleton';

const CHART_PALETTE = ['#A8E8D0', '#BCA7FF', '#FFB6A8', '#A8DFFF'];

export function StudentDashboard() {
  const { user } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState('All');

  const { data, isLoading, error } = useQuery({
    queryKey: ['student-dashboard'],
    queryFn: () => api.get('/college/dashboard/student'),
  });

  const { data: assignData } = useQuery({
    queryKey: ['student-assignments-summary'],
    queryFn: () => api.get('/assignments'),
  });

  const { data: codingSubsData } = useQuery({
    queryKey: ['student-coding-subs-summary'],
    queryFn: () => api.get('/coding/submissions'),
  });

  const assignments = assignData?.assignments || [];
  const pendingAssignments = assignments.filter((a) => !a.submissions?.length).length;
  const completedAssignments = assignments.filter((a) => a.submissions?.length > 0).length;
  const codingPassed = (codingSubsData?.submissions || []).filter((s) => s.status === 'ACCEPTED').length;

  const enrollments = data?.enrollments || [];
  const avgProgress = enrollments.length
    ? Math.round(enrollments.reduce((acc, e) => acc + (e.progressPct || 0), 0) / enrollments.length)
    : 0;

  const activityData = enrollments.map((enr, idx) => ({
    name: enr.subject.code,
    value: Math.max(enr.progressPct, 5),
    color: CHART_PALETTE[idx % CHART_PALETTE.length],
  }));

  const categories = ['All', ...new Set(enrollments.map((e) => e.subject.category))];
  const filteredEnrollments = enrollments.filter(
    (e) => selectedCategory === 'All' || e.subject.category === selectedCategory
  );
  const filteredClasses = (data?.upcomingClasses || []).filter(
    (c) => selectedCategory === 'All' || c.subject.category === selectedCategory
  );

  const rightPanel = (
    <>
      <div className="flex flex-col items-center text-center pt-1">
        <img
          src={user?.avatarUrl || `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(user?.fullName || 'S')}`}
          alt={user?.fullName}
          className="h-20 w-20 rounded-full object-cover border-4 border-white shadow-soft"
        />
        <h2 className="text-lg font-bold mt-3 text-charcoal">{user?.fullName}</h2>
        <p className="text-xs text-muted">
          {data?.profile?.rollNumber} • Semester {data?.profile?.semester}
        </p>
      </div>

      {/* 3-Up Gamified Stats */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl bg-white p-3 text-center border border-borderlight">
          <Trophy className="h-4 w-4 mx-auto text-amber-500 mb-1" />
          <p className="font-bold text-base tabular-nums">{data?.stats?.points ?? 0}</p>
          <p className="text-[11px] text-muted">Points</p>
        </div>
        <div className="rounded-2xl bg-white p-3 text-center border border-borderlight">
          <Award className="h-4 w-4 mx-auto text-emerald-600 mb-1" />
          <p className="font-bold text-base tabular-nums">{data?.stats?.badgesCount ?? 0}</p>
          <p className="text-[11px] text-muted">Badges</p>
        </div>
        <div className="rounded-2xl bg-white p-3 text-center border border-borderlight">
          <BadgeCheck className="h-4 w-4 mx-auto text-purple-600 mb-1" />
          <p className="font-bold text-base tabular-nums">{data?.stats?.certificatesCount ?? 0}</p>
          <p className="text-[11px] text-muted">Certs</p>
        </div>
      </div>

      {/* Subject Progress Donut */}
      <div className="rounded-2xl bg-white p-4 border border-borderlight">
        <div className="flex items-center justify-between mb-2">
          <div>
            <p className="text-xs text-muted">Attendance</p>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="font-bold text-lg tabular-nums">{data?.profile?.attendancePct ?? 94}%</span>
              <span className="rounded-full bg-[#D8FF50] px-2 py-0.5 text-[10px] font-bold text-darknav">
                On Track
              </span>
            </div>
          </div>
          <span className="text-[11px] text-muted bg-canvas px-2.5 py-1 rounded-full">Semester</span>
        </div>
        <div className="h-44 relative">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={activityData.length > 0 ? activityData : [{ name: 'No Data', value: 100, color: '#EAE8F4' }]}
                innerRadius={48}
                outerRadius={70}
                paddingAngle={4}
                dataKey="value"
              >
                {(activityData.length > 0 ? activityData : [{ name: 'No Data', color: '#EAE8F4' }]).map((entry) => (
                  <Cell key={entry.name} fill={entry.color} stroke="none" />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-[11px] text-muted">CGPA</span>
            <span className="text-xl font-bold tabular-nums">{data?.profile?.cgpa?.toFixed(2) ?? '—'}</span>
          </div>
        </div>
      </div>

      {/* Upcoming Deadlines */}
      <div className="rounded-2xl bg-white p-4 border border-borderlight space-y-2.5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold text-charcoal">Upcoming Deadlines</p>
          <Link to="/assignments" className="text-[11px] font-semibold text-muted hover:text-charcoal">
            View all
          </Link>
        </div>
        {assignments.length === 0 ? (
          <p className="text-xs text-muted">No pending deadlines.</p>
        ) : (
          assignments.slice(0, 3).map((a) => (
            <Link
              key={a.id}
              to={`/assignments/${a.id}`}
              className="block rounded-xl bg-canvas/50 p-2.5 hover:bg-canvas transition text-xs"
            >
              <p className="font-semibold truncate">{a.title}</p>
              <p className="text-[11px] text-muted mt-0.5">Due {formatDateTime(a.dueDate)}</p>
            </Link>
          ))
        )}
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

  if (error) {
    return (
      <AppShell>
        <div className="rounded-3xl bg-[#FFB6A8]/35 p-6 text-sm text-charcoal">
          Failed to load dashboard: {error.message}
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell rightPanel={rightPanel}>
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-charcoal">
            {getGreeting()}, {user?.fullName?.split(' ')[0]} 👋
          </h1>
          <p className="text-sm text-muted mt-1">
            {data?.profile?.department?.name} • Semester {data?.profile?.semester} • Overall Progress {avgProgress}%
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link to="/assignments">
            <Button variant="outline" size="md" className="rounded-full">
              <Sparkles className="h-4 w-4 text-purple-600" /> Assignments
            </Button>
          </Link>
          <Link to="/coding">
            <Button size="md" className="rounded-full bg-[#171717] text-[#D8FF50] hover:bg-[#171717]/90">
              <Code2 className="h-4 w-4" /> Coding Lab
            </Button>
          </Link>
        </div>
      </div>

      {/* Pastel Stat Widgets */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          tone="mint"
          icon={BookOpen}
          label="Enrolled Subjects"
          value={data?.stats?.enrolledSubjects ?? 0}
          hint={`${avgProgress}% avg progress`}
        />
        <StatCard
          tone="purple"
          icon={FileCheck2}
          label="Pending Assignments"
          value={pendingAssignments}
          hint={`${completedAssignments} submitted`}
        />
        <StatCard
          tone="sky"
          icon={Code2}
          label="Coding Accepted"
          value={codingPassed}
          hint={`${data?.codingExams?.length || 0} active exams`}
        />
        <StatCard
          tone="yellow"
          icon={CheckCircle2}
          label="Upcoming Classes"
          value={data?.stats?.upcomingClassesCount ?? 0}
          hint="This week"
        />
      </div>

      {/* Category Filter Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`shrink-0 rounded-2xl px-4 py-1.5 text-xs font-semibold transition border ${
              selectedCategory === cat
                ? 'bg-[#171717] text-[#D8FF50] border-[#171717]'
                : 'bg-white text-charcoal border-[#EAEAEA] hover:bg-[#EAE8F4]/60'
            }`}
          >
            {cat === 'All' ? 'All Subjects' : cat}
          </button>
        ))}
      </div>

      {/* Continue Learning & Upcoming Classes */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Continue Learning</h2>
          <Link to="/student/classes" className="text-xs font-semibold text-muted hover:text-charcoal">
            View all subjects
          </Link>
        </div>
        <div className="space-y-3">
          {filteredEnrollments.map((enr) => {
            const colorClass = SUBJECT_COLOR_MAP[enr.subject.colorTag] || 'bg-[#A8E8D0]/45';
            return (
              <div
                key={enr.id}
                className="rounded-2xl bg-[#FAFAFC] border border-borderlight p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-white hover:shadow-soft transition"
              >
                <div className="flex items-center gap-4">
                  <div className={`h-11 w-11 rounded-2xl ${colorClass} flex items-center justify-center shrink-0`}>
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold text-muted">
                      {enr.subject.code} • {enr.subject.category}
                    </span>
                    <h4 className="font-bold text-sm">{enr.subject.name}</h4>
                  </div>
                </div>
                <div className="flex items-center gap-6 justify-between sm:justify-end">
                  <div className="text-xs">
                    <p className="text-muted">Modules</p>
                    <p className="font-semibold tabular-nums">
                      {enr.completedModules} / {enr.subject.totalModules}
                    </p>
                  </div>
                  <div className="w-28">
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-muted">Progress</span>
                      <span className="font-bold tabular-nums">{enr.progressPct}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#EAE8F4] overflow-hidden">
                      <div className="h-full bg-[#171717] rounded-full transition-all duration-500" style={{ width: `${enr.progressPct}%` }} />
                    </div>
                  </div>
                  <Link to="/student/classes">
                    <Button size="sm" variant="outline">Resume</Button>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Upcoming Classes */}
      {filteredClasses.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold">Upcoming Classes</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {filteredClasses.slice(0, 2).map((cls, idx) => (
              <Card key={cls.id} className="overflow-hidden border-borderlight">
                <div className={`${idx % 2 === 0 ? 'bg-[#A8E8D0]/45' : 'bg-[#A8DFFF]/45'} px-5 py-3 flex items-center justify-between`}>
                  <span className="rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {cls.scheduleText}
                  </span>
                  <span className="text-xs font-semibold">{cls.room || 'Campus'}</span>
                </div>
                <CardContent className="p-5 flex items-end justify-between gap-3">
                  <div>
                    <Badge variant={idx % 2 === 0 ? 'mint' : 'lavender'}>{cls.subject.code}</Badge>
                    <h3 className="font-bold text-base mt-2">{cls.title}</h3>
                    <p className="text-xs text-muted mt-0.5">{cls.teacherProfile?.user?.fullName || 'Faculty'}</p>
                  </div>
                  <Link to="/student/classes">
                    <Button size="sm" variant="outline">Open</Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Four Academic Platform Shortcuts */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold">Academic Platforms</h2>
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <ModuleCard
            to="/assignments"
            icon={FileCheck2}
            title="AI Assignments"
            description="Upload handwritten pages for OCR & faculty grading."
            badge={`${assignments.length} Open`}
            actionLabel="Open Assignments"
            accent="purple"
          />
          <ModuleCard
            to="/coding"
            icon={Code2}
            title="Coding Lab"
            description="Timed Monaco IDE exams in C, C++, Java & Python."
            badge={`${data?.codingExams?.length || 0} Exams`}
            actionLabel="Launch IDE"
            accent="mint"
          />
          <ModuleCard
            to="/student/records"
            icon={GraduationCap}
            title="Academics"
            description="Attendance, semester grades, and subject progress."
            badge={`CGPA ${data?.profile?.cgpa?.toFixed(2) ?? '—'}`}
            actionLabel="View Records"
            accent="sky"
          />
          <ModuleCard
            to="/marketplace"
            icon={ShoppingBag}
            title="Marketplace"
            description="Buy & sell textbooks, calculators & study notes."
            badge="Campus Only"
            actionLabel="Browse Items"
            accent="coral"
          />
        </div>
      </section>
    </AppShell>
  );
}
