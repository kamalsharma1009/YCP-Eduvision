import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  BookOpen,
  Code2,
  FileCheck2,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  Megaphone,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { api } from '../../lib/api';
import { cn } from '../../lib/utils';
import { Logo } from './Logo';
import { ThemeToggle } from '../ui/ThemeToggle';

function getNavItems(role) {
  if (role === 'TEACHER') {
    return [
      { to: '/teacher/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/teacher/classes', label: 'Classes & Subjects', icon: BookOpen },
      { to: '/teacher/assessments/new', label: 'Assessments', icon: GraduationCap },
      { to: '/teacher/reviews', label: 'AI Evaluation Review', icon: FileCheck2 },
      { to: '/teacher/coding-exams', label: 'Coding Exams', icon: Code2 },
      { to: '/announcements', label: 'Announcements', icon: Megaphone },
      { to: '/marketplace', label: 'Marketplace', icon: ShoppingBag },
    ];
  }
  if (role === 'ADMIN') {
    return [
      { to: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard },
      { to: '/admin/users', label: 'User Management', icon: Users },
      { to: '/admin/academics', label: 'Academics', icon: BookOpen },
      { to: '/admin/moderation', label: 'Moderation', icon: ShieldCheck },
      { to: '/admin/audit-logs', label: 'Audit Logs', icon: FileCheck2 },
      { to: '/announcements', label: 'Announcements', icon: Megaphone },
    ];
  }
  return [
    { to: '/student/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/student/classes', label: 'Classes & Subjects', icon: BookOpen },
    { to: '/student/records', label: 'Academic Records', icon: GraduationCap },
    { to: '/evaluations', label: 'AI Answer Eval', icon: FileCheck2 },
    { to: '/coding', label: 'Coding Exams', icon: Code2 },
    { to: '/marketplace', label: 'Marketplace', icon: ShoppingBag },
    { to: '/announcements', label: 'Announcements', icon: Megaphone },
  ];
}

export function AppShell({ children, rightPanel, searchValue, onSearchChange, searchPlaceholder = 'Search courses, exams, listings...' }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const { data: notifData } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.get('/notifications'),
    enabled: Boolean(user),
    refetchInterval: 45000,
  });

  const unreadCount = notifData?.unreadCount || 0;
  const navItems = getNavItems(user?.role);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-ivory text-charcoal flex">
      {/* Slim Desktop Vertical Rail */}
      <aside className="hidden lg:flex flex-col items-center justify-between w-[80px] shrink-0 bg-stone/90 border-r border-charcoal/[0.06] py-5 sticky top-0 h-screen">
        <div className="flex flex-col items-center gap-5">
          <Link to="/" title="YCP EduVision">
            <Logo compact />
          </Link>

          <Link
            to="/notifications"
            title="Notifications"
            className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-white border border-charcoal/[0.07] text-charcoal hover:bg-mint/60 transition"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Link>

          <nav className="flex flex-col items-center gap-2 pt-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  title={item.label}
                  className={({ isActive }) =>
                    cn(
                      'flex h-11 w-11 items-center justify-center rounded-2xl transition-all duration-150',
                      isActive
                        ? 'bg-charcoal text-ivory shadow-soft'
                        : 'text-muted hover:bg-white hover:text-charcoal'
                    )
                  }
                >
                  <Icon className="h-5 w-5" />
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col items-center gap-2.5">
          <ThemeToggle compact />
          <Link
            to="/help"
            title="Help & Guide"
            className="flex h-10 w-10 items-center justify-center rounded-2xl text-muted hover:bg-white hover:text-charcoal transition"
          >
            <HelpCircle className="h-5 w-5" />
          </Link>
          <Link
            to="/settings"
            title="Profile & Settings"
            className="flex h-10 w-10 items-center justify-center rounded-2xl text-muted hover:bg-white hover:text-charcoal transition"
          >
            <Settings className="h-5 w-5" />
          </Link>
          <button
            onClick={handleLogout}
            title="Sign Out"
            className="flex h-10 w-10 items-center justify-center rounded-2xl text-muted hover:bg-peach hover:text-charcoal transition"
          >
            <LogOut className="h-4 w-4" />
          </button>
          <Link to="/settings" title={user?.fullName} className="mt-1">
            <img
              src={user?.avatarUrl || `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(user?.fullName || 'YCP')}`}
              alt={user?.fullName}
              className="h-10 w-10 rounded-full object-cover border-2 border-white shadow-soft"
            />
          </Link>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-charcoal/40" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-72 bg-ivory h-full p-5 flex flex-col justify-between shadow-card">
            <div>
              <div className="flex items-center justify-between mb-6">
                <Logo />
                <button onClick={() => setMobileOpen(false)} className="p-2 rounded-xl hover:bg-stone">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="space-y-1.5">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition',
                          isActive ? 'bg-charcoal text-ivory' : 'text-charcoal/80 hover:bg-stone'
                        )
                      }
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </NavLink>
                  );
                })}
              </nav>
            </div>
            <div className="border-t border-charcoal/10 pt-4 space-y-2">
              <Link
                to="/settings"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-3 rounded-2xl px-3.5 py-2 text-sm text-charcoal hover:bg-stone"
              >
                <Settings className="h-4 w-4" /> Profile &amp; Settings
              </Link>
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2 text-sm text-red-600 hover:bg-peach/60"
              >
                <LogOut className="h-4 w-4" /> Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content + Right Contextual Panel */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Top Bar */}
        <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-stone/70 border-b border-charcoal/[0.06] sticky top-0 z-30 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(true)} className="p-2 rounded-xl bg-white border border-charcoal/10">
              <Menu className="h-5 w-5" />
            </button>
            <Logo />
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle compact />
            <Link to="/notifications" className="relative p-2 rounded-xl bg-white border border-charcoal/10">
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-red-500" />}
            </Link>
          </div>
        </header>

        <div className="flex-1 flex flex-col xl:flex-row gap-6 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          <main className="flex-1 min-w-0 space-y-6">
            {onSearchChange && (
              <div className="relative max-w-md">
                <Search className="h-4 w-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchValue}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full h-10 rounded-2xl border border-charcoal/10 bg-white pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-charcoal/10"
                />
              </div>
            )}
            {children}
          </main>

          {rightPanel && (
            <aside className="w-full xl:w-[330px] shrink-0">
              <div className="rounded-3xl bg-stone/80 border border-charcoal/[0.06] p-5 space-y-5 xl:sticky xl:top-6">
                {rightPanel}
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
