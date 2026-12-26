import { useEffect, useRef, useState } from 'react';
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
import { SmartImage } from '../components/shared/SmartImage';
import { AmbientParticles } from '../components/landing/AmbientParticles';
import { useAuth } from '../lib/auth';

const modules = [
  {
    title: 'College Management',
    desc: 'Departments, courses, classes, enrollments, attendance-ready schedules, and announcements in one calm workspace.',
    icon: GraduationCap,
    bg: 'bg-mint',
    accent: 'from-mint/70 to-sage/40',
  },
  {
    title: 'AI Handwritten Evaluation',
    desc: 'Upload scanned answer sheets for OCR extraction and rubric-aligned AI suggestions with mandatory teacher approval.',
    icon: FileCheck2,
    bg: 'bg-lavender',
    accent: 'from-lavender/80 to-lavender/30',
  },
  {
    title: 'Online Coding Examination',
    desc: 'Timed Monaco Editor exams with isolated Judge0 execution, hidden test cases, and instant performance analytics.',
    icon: Code2,
    bg: 'bg-peach',
    accent: 'from-peach/80 to-peach/30',
  },
  {
    title: 'Student Marketplace',
    desc: 'Campus-only peer exchange for textbooks, scientific calculators, and study notes with admin moderation.',
    icon: ShoppingBag,
    bg: 'bg-butter',
    accent: 'from-butter/80 to-butter/30',
  },
];

const HERO_WORDS = ['Invest', 'in', 'a', 'smarter', 'campus', 'experience.'];

function useScrollReveal() {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.14 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return [ref, visible];
}

export function LandingPage() {
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [progressWidth, setProgressWidth] = useState(0);

  const [howRef, howVisible] = useScrollReveal();
  const [modulesRef, modulesVisible] = useScrollReveal();
  const [benefitsRef, benefitsVisible] = useScrollReveal();

  const dashboardPath =
    user?.role === 'ADMIN'
      ? '/admin/dashboard'
      : user?.role === 'TEACHER'
      ? '/teacher/dashboard'
      : '/student/dashboard';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 14);
    window.addEventListener('scroll', onScroll, { passive: true });
    const timer = setTimeout(() => setProgressWidth(68), 280);
    return () => {
      window.removeEventListener('scroll', onScroll);
      clearTimeout(timer);
    };
  }, []);

  return (
    <div className="min-h-screen bg-ivory text-charcoal overflow-x-clip">
      {/* Top Navbar */}
      <header
        className={`sticky top-0 z-40 transition-all duration-300 ${
          scrolled
            ? 'bg-ivory/90 backdrop-blur-md border-b border-charcoal/[0.08] shadow-soft'
            : 'bg-ivory/60 backdrop-blur-xs border-b border-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Logo />
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-muted">
            {[
              { href: '#modules', label: 'Modules' },
              { href: '#how-it-works', label: 'How It Works' },
              { href: '#benefits', label: 'Why YCP EduVision' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="relative py-1 hover:text-charcoal transition-colors duration-200 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[1.5px] after:w-0 after:bg-charcoal after:transition-all after:duration-300 hover:after:w-full"
              >
                {item.label}
              </a>
            ))}
            <Link
              to="/login"
              className="relative py-1 hover:text-charcoal transition-colors duration-200 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[1.5px] after:w-0 after:bg-charcoal after:transition-all after:duration-300 hover:after:w-full"
            >
              Sign In
            </Link>
          </nav>
          <div className="flex items-center gap-3">
            {user ? (
              <Link to={dashboardPath}>
                <Button className="group transition-transform duration-200 hover:-translate-y-0.5">
                  Go to Dashboard{' '}
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" className="transition-colors duration-200">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register">
                  <Button className="transition-transform duration-200 hover:-translate-y-0.5">
                    Get Started
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section with Animated Gradient Mesh & Subtle Ambient Particles */}
      <section className="relative bg-mesh-animated border-y border-charcoal/[0.06] overflow-hidden">
        {/* Soft Blurred Ambient Light Spots */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-mint/50 blur-3xl animate-ambient-orb"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-10 h-96 w-96 rounded-full bg-lavender/50 blur-3xl animate-ambient-orb"
          style={{ animationDelay: '-7s' }}
        />

        <AmbientParticles />

        <div className="relative z-10 max-w-7xl mx-auto px-6 pt-14 pb-20 grid lg:grid-cols-12 gap-10 items-center">
          {/* Left Column */}
          <div className="lg:col-span-7 space-y-6">
            <div
              className="animate-word-reveal inline-flex items-center gap-2 rounded-full bg-mint/90 px-4 py-1.5 text-xs font-semibold text-charcoal border border-sage shadow-soft"
              style={{ animationDelay: '40ms' }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Four Academic Platforms. One Calm Workspace.
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.1] text-charcoal">
              {HERO_WORDS.map((word, idx) => (
                <span
                  key={idx}
                  className="animate-word-reveal inline-block mr-[0.28em]"
                  style={{ animationDelay: `${120 + idx * 65}ms` }}
                >
                  {word}
                </span>
              ))}
            </h1>

            <p
              className="animate-word-reveal text-base sm:text-lg text-muted max-w-xl leading-relaxed"
              style={{ animationDelay: '420ms' }}
            >
              YCP EduVision unifies college academics, AI-assisted handwritten answer evaluation, isolated online coding exams, and a trusted student marketplace—designed for clarity, fairness, and focus.
            </p>

            <div
              className="animate-word-reveal flex flex-wrap items-center gap-4 pt-2"
              style={{ animationDelay: '520ms' }}
            >
              <Link to="/register">
                <Button
                  size="lg"
                  className="group transition-all duration-300 hover:-translate-y-0.5 hover:shadow-card"
                >
                  Create Student or Faculty Account{' '}
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Button>
              </Link>
              <Link to="/login">
                <Button
                  variant="outline"
                  size="lg"
                  className="transition-all duration-300 hover:-translate-y-0.5 hover:bg-white"
                >
                  Explore Demo Accounts
                </Button>
              </Link>
            </div>
          </div>

          {/* Right Column — Interactive Floating Semester Dashboard */}
          <div className="lg:col-span-5">
            <div className="animate-float-slow rounded-3xl bg-white/95 border border-charcoal/10 shadow-card p-6 space-y-4 transition-all duration-500 hover:-translate-y-1 hover:shadow-xl">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted font-medium">Today&apos;s Snapshot</p>
                  <h3 className="font-serif text-xl font-semibold">Semester 5 Overview</h3>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-mint px-3 py-1 text-xs font-semibold border border-sage/60">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse" />
                  Active
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-mint/70 p-4 border border-sage/40 transition-all duration-300 hover:-translate-y-0.5 hover:bg-mint/90 cursor-default">
                  <p className="text-xs text-charcoal/70">AI Answer Review</p>
                  <p className="font-serif text-2xl font-semibold mt-1">9.2 / 10</p>
                  <div className="h-1 w-full rounded-full bg-white/70 mt-2 overflow-hidden">
                    <div className="h-full rounded-full bg-emerald-700/70 transition-all duration-1000" style={{ width: `${progressWidth > 0 ? 92 : 0}%` }} />
                  </div>
                  <p className="text-[11px] text-charcoal/70 mt-1.5">Teacher Approved</p>
                </div>

                <div className="rounded-2xl bg-lavender/80 p-4 border border-purple-200/60 transition-all duration-300 hover:-translate-y-0.5 hover:bg-lavender cursor-default">
                  <p className="text-xs text-charcoal/70">Coding Lab</p>
                  <p className="font-serif text-2xl font-semibold mt-1">4 / 4 Passed</p>
                  <div className="h-1 w-full rounded-full bg-white/70 mt-2 overflow-hidden">
                    <div className="h-full rounded-full bg-charcoal/70 transition-all duration-1000" style={{ width: `${progressWidth > 0 ? 100 : 0}%` }} />
                  </div>
                  <p className="text-[11px] text-charcoal/70 mt-1.5">Python • Judge0</p>
                </div>
              </div>

              <div className="rounded-2xl bg-stone p-4 space-y-2.5 border border-charcoal/[0.06] transition-all duration-300 hover:bg-stone/90">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-peach flex items-center justify-center">
                      <BookOpen className="h-5 w-5 text-charcoal" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold">CS301 • Algorithms</p>
                      <p className="text-xs text-muted">Next class at 10:30 AM</p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold bg-white px-3 py-1.5 rounded-xl border border-charcoal/10 shadow-2xs">
                    68% Done
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white overflow-hidden">
                  <div
                    className="h-full rounded-full bg-charcoal transition-all duration-1000 ease-out"
                    style={{ width: `${progressWidth}%` }}
                  />
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-charcoal/10 group">
                <SmartImage
                  src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=800&q=80"
                  alt="Students collaborating on campus"
                  className="w-full h-36 object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        ref={howRef}
        className={`reveal-section max-w-7xl mx-auto px-6 pt-16 pb-6 ${howVisible ? 'is-visible' : ''}`}
      >
        <div className="max-w-2xl mb-10">
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold">How YCP EduVision Works</h2>
          <p className="text-muted mt-2">
            Designed for daily academic clarity across Students, Teachers, and Administrators.
          </p>
        </div>

        <div className="relative">
          {/* Subtle Desktop Connecting Line */}
          <div
            aria-hidden="true"
            className="hidden lg:block absolute top-8 left-12 right-12 h-px bg-charcoal/10"
          />

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { step: '01', title: 'Organize Academics', desc: 'Departments, subjects, timetables, and notices stay synced.', dot: 'bg-mint' },
              { step: '02', title: 'Scan & Evaluate', desc: 'Students upload handwritten sheets; OCR + Groq suggest rubric marks.', dot: 'bg-lavender' },
              { step: '03', title: 'Code in Isolation', desc: 'Timed Monaco IDE exams run C, C++, Java & Python safely.', dot: 'bg-peach' },
              { step: '04', title: 'Exchange on Campus', desc: 'Peers buy & sell textbooks and calculators with admin moderation.', dot: 'bg-butter' },
            ].map((item) => (
              <div
                key={item.step}
                className="relative rounded-3xl bg-stone/75 border border-charcoal/[0.07] p-6 space-y-3 transition-all duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-soft"
              >
                <span className={`inline-flex h-8 w-8 items-center justify-center rounded-full ${item.dot} font-mono text-xs font-semibold text-charcoal border border-charcoal/10`}>
                  {item.step}
                </span>
                <h3 className="font-serif text-lg font-semibold">{item.title}</h3>
                <p className="text-xs text-muted leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Modules Grid */}
      <section
        id="modules"
        ref={modulesRef}
        className={`reveal-section max-w-7xl mx-auto px-6 py-16 ${modulesVisible ? 'is-visible' : ''}`}
      >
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
              <div
                key={m.title}
                className="group relative overflow-hidden rounded-3xl bg-white border border-charcoal/[0.08] p-6 shadow-soft flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-card hover:border-charcoal/15"
              >
                <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${m.accent} opacity-80 group-hover:opacity-100 transition-opacity`} />
                <div>
                  <div
                    className={`h-12 w-12 rounded-2xl ${m.bg} flex items-center justify-center mb-5 transition-transform duration-300 group-hover:scale-105`}
                  >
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
      <section
        id="benefits"
        ref={benefitsRef}
        className={`reveal-section max-w-7xl mx-auto px-6 py-16 ${benefitsVisible ? 'is-visible' : ''}`}
      >
        <div className="rounded-3xl bg-stone border border-charcoal/[0.07] p-8 sm:p-12 space-y-8">
          <div className="max-w-2xl">
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold">Why YCP EduVision</h2>
            <p className="text-sm text-muted mt-2">
              Built around academic integrity, fair evaluation, and transparent student-faculty collaboration.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="rounded-2xl bg-white/80 border border-charcoal/[0.06] p-6 space-y-3 transition-all duration-300 hover:-translate-y-0.5 hover:bg-white hover:shadow-soft">
              <div className="h-10 w-10 rounded-xl bg-mint flex items-center justify-center">
                <ShieldCheck className="h-5 w-5 text-charcoal" />
              </div>
              <h3 className="font-serif text-xl font-semibold">Human-in-the-Loop AI</h3>
              <p className="text-sm text-muted leading-relaxed">
                AI marks are strictly advisory suggestions. Every grade requires explicit faculty review and publication.
              </p>
            </div>
            <div className="rounded-2xl bg-white/80 border border-charcoal/[0.06] p-6 space-y-3 transition-all duration-300 hover:-translate-y-0.5 hover:bg-white hover:shadow-soft">
              <div className="h-10 w-10 rounded-xl bg-lavender flex items-center justify-center">
                <Code2 className="h-5 w-5 text-charcoal" />
              </div>
              <h3 className="font-serif text-xl font-semibold">Sandboxed Code Execution</h3>
              <p className="text-sm text-muted leading-relaxed">
                Student submissions run in isolated Judge0 containers with strict CPU, memory, and rate limits.
              </p>
            </div>
            <div className="rounded-2xl bg-white/80 border border-charcoal/[0.06] p-6 space-y-3 transition-all duration-300 hover:-translate-y-0.5 hover:bg-white hover:shadow-soft">
              <div className="h-10 w-10 rounded-xl bg-peach flex items-center justify-center">
                <CheckCircle2 className="h-5 w-5 text-charcoal" />
              </div>
              <h3 className="font-serif text-xl font-semibold">Role-Based Security</h3>
              <p className="text-sm text-muted leading-relaxed">
                JWT authentication, refresh token rotation, hidden test-case protection, and full administrative audit logs.
              </p>
            </div>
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
