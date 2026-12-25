import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Code2,
  FileCheck2,
  GraduationCap,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { Logo } from '../components/layout/Logo';
import { Button } from '../components/ui/Button';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { SmartImage } from '../components/shared/SmartImage';
import { useAuth } from '../lib/auth';

const modules = [
  {
    title: 'College Management',
    desc: 'Departments, courses, classes, enrollments, attendance-ready schedules, and announcements in one calm workspace.',
    icon: GraduationCap,
    bg: 'bg-mint',
  },
  {
    title: 'AI Handwritten Evaluation',
    desc: 'Upload scanned answer sheets for OCR extraction and rubric-aligned AI suggestions with mandatory teacher approval.',
    icon: FileCheck2,
    bg: 'bg-lavender',
  },
  {
    title: 'Online Coding Examination',
    desc: 'Timed Monaco Editor exams with isolated Judge0 execution, hidden test cases, and instant performance analytics.',
    icon: Code2,
    bg: 'bg-peach',
  },
  {
    title: 'Student Marketplace',
    desc: 'Campus-only peer exchange for textbooks, scientific calculators, and study notes with admin moderation.',
    icon: ShoppingBag,
    bg: 'bg-butter',
  },
];

export function LandingPage() {
  const { user } = useAuth();
  const dashboardPath =
    user?.role === 'ADMIN'
      ? '/admin/dashboard'
      : user?.role === 'TEACHER'
      ? '/teacher/dashboard'
      : '/student/dashboard';

  return (
    <div className="min-h-screen bg-ivory text-charcoal">
      {/* Top Navbar */}
      <header className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between">
        <Logo />
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-muted">
          <a href="#modules" className="hover:text-charcoal transition">Modules</a>
          <a href="#how-it-works" className="hover:text-charcoal transition">How It Works</a>
          <a href="#benefits" className="hover:text-charcoal transition">Why YCP EduVision</a>
          <Link to="/login" className="hover:text-charcoal transition">Sign In</Link>
        </nav>
        <div className="flex items-center gap-3">
          <ThemeToggle compact />
          {user ? (
            <Link to={dashboardPath}>
              <Button>
                Go to Dashboard <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost">Sign In</Button>
              </Link>
              <Link to="/register">
                <Button>Get Started</Button>
              </Link>
            </>
          )}
        </div>
      </header>

      {/* Hero Section with Animated Gradient Mesh */}
      <section className="bg-mesh-animated border-y border-charcoal/[0.06]">
        <div className="max-w-7xl mx-auto px-6 pt-14 pb-20 grid lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-mint px-4 py-1.5 text-xs font-semibold text-charcoal border border-sage">
            <Sparkles className="h-3.5 w-3.5" />
            Four Academic Platforms. One Calm Workspace.
          </div>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.1] text-charcoal">
            Invest in a smarter campus experience.
          </h1>
          <p className="text-base sm:text-lg text-muted max-w-xl leading-relaxed">
            YCP EduVision unifies college academics, AI-assisted handwritten answer evaluation, isolated online coding exams, and a trusted student marketplace—designed for clarity, fairness, and focus.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link to="/register">
              <Button size="lg">
                Create Student or Faculty Account <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="outline" size="lg">
                Explore Demo Accounts
              </Button>
            </Link>
          </div>
        </div>

        {/* Visual Preview Card */}
        <div className="lg:col-span-5">
          <div className="rounded-3xl bg-white border border-charcoal/10 shadow-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted font-medium">Today&apos;s Snapshot</p>
                <h3 className="font-serif text-xl font-semibold">Semester 5 Overview</h3>
              </div>
              <span className="rounded-full bg-mint px-3 py-1 text-xs font-semibold">Active</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-mint/70 p-4">
                <p className="text-xs text-charcoal/70">AI Answer Review</p>
                <p className="font-serif text-2xl font-semibold mt-1">9.2 / 10</p>
                <p className="text-[11px] text-charcoal/70 mt-1">Teacher Approved</p>
              </div>
              <div className="rounded-2xl bg-lavender/80 p-4">
                <p className="text-xs text-charcoal/70">Coding Lab</p>
                <p className="font-serif text-2xl font-semibold mt-1">4 / 4 Passed</p>
                <p className="text-[11px] text-charcoal/70 mt-1">Python • Judge0</p>
              </div>
            </div>
            <div className="rounded-2xl bg-stone p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-peach flex items-center justify-center">
                  <BookOpen className="h-5 w-5 text-charcoal" />
                </div>
                <div>
                  <p className="text-sm font-semibold">CS301 • Algorithms</p>
                  <p className="text-xs text-muted">Next class at 10:30 AM</p>
                </div>
              </div>
              <span className="text-xs font-semibold bg-white px-3 py-1.5 rounded-xl border border-charcoal/10">
                68% Done
              </span>
            </div>
            <SmartImage
              src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=800&q=80"
              alt="Students collaborating on campus"
              className="w-full h-36 object-cover rounded-2xl border border-charcoal/10"
            />
          </div>
        </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-6 pt-16 pb-6">
        <div className="max-w-2xl mb-8">
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold">How YCP EduVision Works</h2>
          <p className="text-muted mt-2">Designed for daily academic clarity across Students, Teachers, and Administrators.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { step: '01', title: 'Organize Academics', desc: 'Departments, subjects, timetables, and notices stay synced.' },
            { step: '02', title: 'Scan & Evaluate', desc: 'Students upload handwritten sheets; OCR + Groq suggest rubric marks.' },
            { step: '03', title: 'Code in Isolation', desc: 'Timed Monaco IDE exams run C, C++, Java & Python safely.' },
            { step: '04', title: 'Exchange on Campus', desc: 'Peers buy & sell textbooks and calculators with admin moderation.' },
          ].map((item) => (
            <div key={item.step} className="rounded-3xl bg-stone/70 border border-charcoal/[0.07] p-5 space-y-2">
              <span className="font-mono text-xs font-semibold text-muted">{item.step}</span>
              <h3 className="font-serif text-lg font-semibold">{item.title}</h3>
              <p className="text-xs text-muted leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Modules Grid */}
      <section id="modules" className="max-w-7xl mx-auto px-6 py-16">
        <div className="max-w-2xl mb-10">
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold">Four Integrated Modules</h2>
          <p className="text-muted mt-2">
            Every workflow connects seamlessly with role-based permissions for Students, Teachers, and Administrators.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {modules.map((m) => {
            const Icon = m.icon;
            return (
              <div key={m.title} className="rounded-3xl bg-white border border-charcoal/[0.08] p-6 shadow-soft flex flex-col justify-between">
                <div>
                  <div className={`h-12 w-12 rounded-2xl ${m.bg} flex items-center justify-center mb-5`}>
                    <Icon className="h-6 w-6 text-charcoal" />
                  </div>
                  <h3 className="font-serif text-xl font-semibold mb-2">{m.title}</h3>
                  <p className="text-sm text-muted leading-relaxed">{m.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Benefits */}
      <section id="benefits" className="max-w-7xl mx-auto px-6 py-16">
        <div className="rounded-3xl bg-stone border border-charcoal/[0.07] p-8 sm:p-12 grid md:grid-cols-3 gap-8">
          <div className="space-y-2">
            <ShieldCheck className="h-6 w-6 text-charcoal" />
            <h3 className="font-serif text-xl font-semibold">Human-in-the-Loop AI</h3>
            <p className="text-sm text-muted">
              AI marks are strictly advisory suggestions. Every grade requires explicit faculty review and publication.
            </p>
          </div>
          <div className="space-y-2">
            <Code2 className="h-6 w-6 text-charcoal" />
            <h3 className="font-serif text-xl font-semibold">Sandboxed Code Execution</h3>
            <p className="text-sm text-muted">
              Student submissions run in isolated Judge0 containers with strict CPU, memory, and rate limits.
            </p>
          </div>
          <div className="space-y-2">
            <CheckCircle2 className="h-6 w-6 text-charcoal" />
            <h3 className="font-serif text-xl font-semibold">Role-Based Security</h3>
            <p className="text-sm text-muted">
              JWT authentication, refresh token rotation, hidden test-case protection, and full administrative audit logs.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-charcoal/10 py-10 mt-10">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted">
          <Logo />
          <p>© {new Date().getFullYear()} YCP EduVision. Built for modern academic institutions.</p>
        </div>
      </footer>
    </div>
  );
}
