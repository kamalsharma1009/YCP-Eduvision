import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Award,
  BookOpen,
  Code2,
  FileCheck2,
  ShoppingBag,
  Sparkles,
  Trophy,
  BadgeCheck,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { AppShell } from '../../components/layout/AppShell';
import { useAuth } from '../../lib/auth';
import { api } from '../../lib/api';
import { getGreeting, SUBJECT_COLOR_MAP, formatDateTime } from '../../lib/utils';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Card, CardContent } from '../../components/ui/Card';
import { DashboardSkeleton } from '../../components/ui/Skeleton';

const CHART_PALETTE = ['#B8DCCB', '#E8E1FA', '#F8E4DD', '#FCE9C8'];

export function StudentDashboard() {
  const { user } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState('All');

  const { data, isLoading, error } = useQuery({
    queryKey: ['student-dashboard'],
    queryFn: () => api.get('/college/dashboard/student'),
  });

  const activityData = (data?.enrollments || []).map((enr, idx) => ({
    name: enr.subject.code,
    value: Math.max(enr.progressPct, 5),
    color: CHART_PALETTE[idx % CHART_PALETTE.length],
  }));

  const categories = ['All', ...new Set((data?.enrollments || []).map((e) => e.subject.category))];

  const filteredEnrollments = (data?.enrollments || []).filter(
    (e) => selectedCategory === 'All' || e.subject.category === selectedCategory
  );

  const filteredClasses = (data?.upcomingClasses || []).filter(
    (c) => selectedCategory === 'All' || c.subject.category === selectedCategory
  );

  const rightPanel = (
    <>
      <div className="flex flex-col items-center text-center pt-2">
        <img
          src={user?.avatarUrl || `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(user?.fullName || 'S')}`}
          alt={user?.fullName}
          className="h-20 w-20 rounded-full object-cover border-4 border-white shadow-soft"
        />
        <h2 className="font-serif text-xl font-semibold mt-3">{user?.fullName}</h2>
        <p className="text-xs text-muted">
          {data?.profile?.rollNumber} • Sem {data?.profile?.semester}
        </p>
      </div>

      {/* 3-Up Stats */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl bg-white p-3 text-center border border-charcoal/[0.06]">
          <Trophy className="h-4 w-4 mx-auto text-amber-600 mb-1" />
          <p className="font-semibold text-base">{data?.stats?.points ?? 0}</p>
          <p className="text-[11px] text-muted">Points</p>
        </div>
        <div className="rounded-2xl bg-white p-3 text-center border border-charcoal/[0.06]">
          <Award className="h-4 w-4 mx-auto text-emerald-600 mb-1" />
          <p className="font-semibold text-base">{data?.stats?.badgesCount ?? 0}</p>
          <p className="text-[11px] text-muted">Badges</p>
        </div>
        <div className="rounded-2xl bg-white p-3 text-center border border-charcoal/[0.06]">
          <BadgeCheck className="h-4 w-4 mx-auto text-purple-600 mb-1" />
          <p className="font-semibold text-base">{data?.stats?.certificatesCount ?? 0}</p>
          <p className="text-[11px] text-muted">Certs</p>
        </div>
      </div>

      {/* Activity Donut */}
      <div className="rounded-2xl bg-white p-4 border border-charcoal/[0.06]">
        <div className="flex items-center justify-between mb-2">
          <div>
            <p className="text-xs text-muted">Study Activity</p>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="font-semibold text-lg">{data?.profile?.attendancePct ?? 94}%</span>
              <span className="rounded-full bg-butter px-2 py-0.5 text-[10px] font-semibold">Great result!</span>
            </div>
          </div>
          <span className="text-[11px] text-muted bg-stone px-2.5 py-1 rounded-full">Semester</span>
        </div>
        <div className="h-44 relative">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={activityData.length > 0 ? activityData : [{ name: 'No Data', value: 100, color: '#E5E5DF' }]}
                innerRadius={48}
                outerRadius={70}
                paddingAngle={4}
                dataKey="value"
              >
                {(activityData.length > 0 ? activityData : [{ name: 'No Data', color: '#E5E5DF' }]).map((entry) => (
                  <Cell key={entry.name} fill={entry.color} stroke="none" />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-[11px] text-muted">CGPA</span>
            <span className="font-serif text-xl font-semibold">{data?.profile?.cgpa?.toFixed(2) ?? '—'}</span>
          </div>
        </div>
      </div>

      {/* Bottom Quick Tiles */}
      <div className="grid grid-cols-2 gap-3">
        <Link to="/student/classes" className="rounded-2xl bg-white p-3.5 border border-charcoal/[0.06] hover:border-charcoal/20 transition">
          <p className="font-semibold text-lg">{data?.stats?.enrolledSubjects ?? 0}</p>
          <p className="text-xs text-muted">Subjects</p>
          <span className="inline-block mt-2 text-[11px] font-semibold underline">View all</span>
        </Link>
        <Link to="/evaluations" className="rounded-2xl bg-white p-3.5 border border-charcoal/[0.06] hover:border-charcoal/20 transition">
          <p className="font-semibold text-lg">{data?.stats?.completedAssessments ?? 0}</p>
          <p className="text-xs text-muted">Evaluations</p>
          <span className="inline-block mt-2 text-[11px] font-semibold underline">View all</span>
        </Link>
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
        <div className="rounded-3xl bg-peach/60 p-6 text-sm text-charcoal">
          Failed to load dashboard: {error.message}
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell rightPanel={rightPanel}>
      {/* Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight">
            {getGreeting()}, {user?.fullName?.split(' ')[0]} 👋
          </h1>
          <p className="text-sm text-muted mt-1">
            {data?.profile?.department?.name} • Track your classes, AI answer evaluations &amp; coding exams
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link to="/evaluations">
            <Button variant="outline" size="md" className="rounded-full">
              <Sparkles className="h-4 w-4 text-amber-600" /> AI Answer Eval
            </Button>
          </Link>
          <Link to="/coding">
            <Button size="md" className="rounded-full">
              <Code2 className="h-4 w-4" /> Coding Exams
            </Button>
          </Link>
        </div>
      </div>

      {/* Category Filter Chips */}
      <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`shrink-0 rounded-2xl px-4 py-2 text-xs font-semibold transition border ${
              selectedCategory === cat
                ? 'bg-charcoal text-ivory border-charcoal'
                : 'bg-white text-charcoal border-charcoal/10 hover:bg-stone'
            }`}
          >
            {cat === 'All' ? 'All Subjects' : cat}
          </button>
        ))}
      </div>

      {/* Upcoming Classes */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl font-semibold">Your Upcoming Classes</h2>
          <Link to="/student/classes" className="text-xs font-semibold text-muted hover:text-charcoal">
            View all
          </Link>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          {filteredClasses.slice(0, 2).map((cls, idx) => {
            const headerBg = idx % 2 === 0 ? 'bg-mint' : 'bg-lavender';
            return (
              <Card key={cls.id} className="overflow-hidden">
                <div className={`${headerBg} px-5 py-4 flex items-center justify-between`}>
                  <span className="rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {cls.scheduleText}
                  </span>
                  <span className="text-xs font-semibold text-charcoal/80">{cls.room || 'Campus'}</span>
                </div>
                <CardContent className="p-5 flex items-end justify-between gap-3">
                  <div>
                    <Badge variant={idx % 2 === 0 ? 'mint' : 'lavender'}>{cls.subject.code}</Badge>
                    <h3 className="font-semibold text-base mt-2">{cls.title}</h3>
                    <p className="text-xs text-muted mt-0.5">
                      {cls.teacherProfile?.user?.fullName || 'Faculty'}
                    </p>
                  </div>
                  <Link to="/student/classes">
                    <Button size="sm" variant="outline">Open</Button>
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* In-Progress Learning Content */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl font-semibold">In-progress learning content</h2>
          <Link to="/student/records" className="text-xs font-semibold text-muted hover:text-charcoal">
            Academic records
          </Link>
        </div>
        <div className="space-y-3">
          {filteredEnrollments.map((enr) => {
            const colorClass = SUBJECT_COLOR_MAP[enr.subject.colorTag] || 'bg-mint';
            return (
              <div
                key={enr.id}
                className="rounded-2xl bg-white border border-charcoal/[0.07] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-soft"
              >
                <div className="flex items-center gap-4">
                  <div className={`h-11 w-11 rounded-2xl ${colorClass} flex items-center justify-center shrink-0`}>
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-medium text-muted">{enr.subject.code} • {enr.subject.category}</span>
                    <h4 className="font-semibold text-sm">{enr.subject.name}</h4>
                  </div>
                </div>
                <div className="flex items-center gap-6 justify-between sm:justify-end">
                  <div className="text-xs">
                    <p className="text-muted">Modules</p>
                    <p className="font-semibold">{enr.completedModules} / {enr.subject.totalModules}</p>
                  </div>
                  <div className="w-24">
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-muted">Progress</span>
                      <span className="font-semibold">{enr.progressPct}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-stone overflow-hidden">
                      <div className="h-full bg-charcoal rounded-full" style={{ width: `${enr.progressPct}%` }} />
                    </div>
                  </div>
                  <Link to="/student/classes">
                    <Button size="sm" variant="outline">Continue</Button>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Quick Access Row: Evaluations, Coding, Marketplace, Announcements */}
      <section className="grid sm:grid-cols-3 gap-4">
        <Link to="/evaluations" className="rounded-3xl bg-lavender/60 border border-charcoal/[0.07] p-5 hover:bg-lavender/80 transition">
          <FileCheck2 className="h-6 w-6 mb-3" />
          <h3 className="font-serif text-lg font-semibold">Handwritten Eval</h3>
          <p className="text-xs text-charcoal/75 mt-1">
            {data?.recentEvaluations?.length || 0} recent submissions &amp; AI feedback
          </p>
          <span className="inline-flex items-center gap-1 text-xs font-semibold mt-3">
            Submit Answer <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>

        <Link to="/coding" className="rounded-3xl bg-mint/70 border border-charcoal/[0.07] p-5 hover:bg-mint transition">
          <Code2 className="h-6 w-6 mb-3" />
          <h3 className="font-serif text-lg font-semibold">Coding Exams</h3>
          <p className="text-xs text-charcoal/75 mt-1">
            {data?.codingExams?.length || 0} active programming assessments
          </p>
          <span className="inline-flex items-center gap-1 text-xs font-semibold mt-3">
            Open IDE <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>

        <Link to="/marketplace" className="rounded-3xl bg-peach/70 border border-charcoal/[0.07] p-5 hover:bg-peach transition">
          <ShoppingBag className="h-6 w-6 mb-3" />
          <h3 className="font-serif text-lg font-semibold">Student Marketplace</h3>
          <p className="text-xs text-charcoal/75 mt-1">
            Buy &amp; sell textbooks, calculators &amp; notes
          </p>
          <span className="inline-flex items-center gap-1 text-xs font-semibold mt-3">
            Browse Items <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>
      </section>

      {/* Latest Announcements */}
      {data?.announcements?.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold">Campus Announcements</h2>
            <Link to="/announcements" className="text-xs font-semibold text-muted hover:text-charcoal">View all</Link>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {data.announcements.slice(0, 2).map((a) => (
              <Card key={a.id}>
                <CardContent className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Badge variant="butter">{a.category}</Badge>
                    <span className="text-[11px] text-muted">{formatDateTime(a.publishedAt)}</span>
                  </div>
                  <h4 className="font-semibold text-sm">{a.title}</h4>
                  <p className="text-xs text-muted line-clamp-2">{a.content}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}
    </AppShell>
  );
}
