import { useEffect, useRef, useState } from 'react';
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
  PanelLeftClose,
  PanelLeftOpen,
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

function getNavItems(role) {
  if (role === 'TEACHER') {
    return [
      { to: '/teacher/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/teacher/classes', label: 'Classes & Subjects', icon: BookOpen },
      { to: '/teacher/assignments', label: 'Assignments', icon: GraduationCap },
      { to: '/teacher/assignments/new', label: 'Create Assignment', icon: FileCheck2 },
      { to: '/teacher/assignments/review', label: 'Submission Review', icon: FileCheck2 },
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
    { to: '/assignments', label: 'Assignments', icon: FileCheck2 },
    { to: '/coding', label: 'Coding Exams', icon: Code2 },
    { to: '/marketplace', label: 'Marketplace', icon: ShoppingBag },
    { to: '/announcements', label: 'Announcements', icon: Megaphone },
  ];
}

const MIN_WIDTH = 190;
const MAX_WIDTH = 340;
const COLLAPSED_WIDTH = 78;

export function AppShell({
  children,
  rightPanel,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search courses, exams, listings...',
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('ycp_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const [sidebarWidth, setSidebarWidth] = useState(() => {
    try {
      const saved = Number(localStorage.getItem('ycp_sidebar_width'));
      return saved >= MIN_WIDTH && saved <= MAX_WIDTH ? saved : 264;
    } catch {
      return 264;
    }
  });

  const [isDragging, setIsDragging] = useState(false);
  const draggingRef = useRef(false);

  useEffect(() => {
    try {
      localStorage.setItem('ycp_sidebar_collapsed', String(collapsed));
    } catch {
      // ignore
    }
  }, [collapsed]);

  useEffect(() => {
    try {
      localStorage.setItem('ycp_sidebar_width', String(sidebarWidth));
    } catch {
      // ignore
    }
  }, [sidebarWidth]);

  useEffect(() => {
    const onMouseMove = (e) => {
      if (!draggingRef.current) return;
      const x = e.clientX;
      if (x < 130) {
        setCollapsed(true);
      } else {
        setCollapsed(false);
        setSidebarWidth(Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, x)));
      }
    };

    const onMouseUp = () => {
      if (draggingRef.current) {
        draggingRef.current = false;
        setIsDragging(false);
        document.body.style.userSelect = '';
        document.body.style.cursor = '';
      }
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, []);

  const startDragging = (e) => {
    e.preventDefault();
    draggingRef.current = true;
    setIsDragging(true);
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'col-resize';
  };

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
      {/* Full / Collapsible / Draggable Desktop Sidebar */}
      <aside
        style={{ width: collapsed ? COLLAPSED_WIDTH : sidebarWidth }}
        className={cn(
          'hidden lg:flex flex-col justify-between shrink-0 bg-stone/90 border-r border-charcoal/[0.07] py-4 px-3 sticky top-0 h-screen select-none',
          !isDragging && 'transition-[width] duration-200 ease-out'
        )}
      >
        {/* Top Section: Brand + Collapse + Notifications + Nav */}
        <div className="flex-1 min-h-0 flex flex-col gap-4 overflow-y-auto overflow-x-hidden pr-0.5">
          <div className={cn('flex items-center', collapsed ? 'flex-col gap-2.5' : 'justify-between px-1')}>
            <Link to="/" title="YCP EduVision" className="shrink-0">
              <Logo compact={collapsed} />
            </Link>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="flex h-8 w-8 items-center justify-center rounded-xl text-muted hover:bg-white hover:text-charcoal border border-transparent hover:border-charcoal/10 transition shrink-0"
            >
              {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>
          </div>

          {/* Notifications Link */}
          <Link
            to="/notifications"
            title="Notifications"
            className={cn(
              'relative flex items-center rounded-2xl bg-white border border-charcoal/[0.07] text-charcoal hover:bg-mint/60 transition',
              collapsed ? 'justify-center h-10 w-10 mx-auto' : 'justify-between px-3.5 py-2.5 text-sm font-medium'
            )}
          >
            <span className="flex items-center gap-2.5">
              <Bell className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Notifications</span>}
            </span>
            {unreadCount > 0 && (
              <span
                className={cn(
                  'flex items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white',
                  collapsed ? 'absolute -top-1 -right-1 h-4 min-w-[16px] px-1' : 'h-5 min-w-[20px] px-1.5'
                )}
              >
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Link>

          {/* Main Navigation */}
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center rounded-2xl transition-all duration-150 font-medium',
                      collapsed ? 'justify-center h-11 w-11 mx-auto' : 'gap-3 px-3.5 py-2.5 text-sm',
                      isActive
                        ? 'bg-charcoal text-ivory shadow-soft'
                        : 'text-charcoal/80 hover:bg-white hover:text-charcoal'
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Bottom Section: Help, Settings, Logout & User Card */}
        <div className="space-y-1 pt-3 border-t border-charcoal/[0.07]">
          <Link
            to="/help"
            title={collapsed ? 'Help & Guide' : undefined}
            className={cn(
              'flex items-center rounded-2xl text-muted hover:bg-white hover:text-charcoal transition font-medium',
              collapsed ? 'justify-center h-10 w-10 mx-auto' : 'gap-3 px-3.5 py-2 text-sm'
            )}
          >
            <HelpCircle className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Help &amp; Guide</span>}
          </Link>
          <Link
            to="/settings"
            title={collapsed ? 'Profile & Settings' : undefined}
            className={cn(
              'flex items-center rounded-2xl text-muted hover:bg-white hover:text-charcoal transition font-medium whitespace-nowrap',
              collapsed ? 'justify-center h-10 w-10 mx-auto' : 'gap-3 px-3.5 py-2 text-sm'
            )}
          >
            <Settings className="h-4 w-4 shrink-0" />
            {!collapsed && <span className="truncate">Profile &amp; Settings</span>}
          </Link>
          <button
            onClick={handleLogout}
            title={collapsed ? 'Sign Out' : undefined}
            className={cn(
              'flex items-center rounded-2xl text-muted hover:bg-peach hover:text-charcoal transition font-medium w-full',
              collapsed ? 'justify-center h-10 w-10 mx-auto' : 'gap-3 px-3.5 py-2 text-sm'
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>

          <Link
            to="/settings"
            title={user?.fullName}
            className={cn(
              'flex items-center rounded-2xl bg-white/80 border border-charcoal/[0.06] mt-2 hover:bg-white transition',
              collapsed ? 'justify-center p-1 mx-auto w-fit' : 'gap-3 p-2.5'
            )}
          >
            <img
              src={user?.avatarUrl || `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(user?.fullName || 'YCP')}`}
              alt={user?.fullName}
              className="h-9 w-9 rounded-full object-cover border border-stone shrink-0"
            />
            {!collapsed && (
              <div className="min-w-0">
                <p className="text-xs font-semibold text-charcoal truncate">{user?.fullName}</p>
                <p className="text-[11px] text-muted truncate">{user?.role}</p>
              </div>
            )}
          </Link>
        </div>

        {/* Drag-to-resize Handle */}
        <div
          onMouseDown={startDragging}
          title="Drag to resize sidebar (drag left to collapse)"
          className="absolute top-0 right-0 h-full w-1.5 cursor-col-resize hover:bg-charcoal/15 active:bg-charcoal/25 transition-colors z-20"
        />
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
                      end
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
            <Link to="/notifications" className="relative p-2 rounded-xl bg-white border border-charcoal/10">
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-red-500" />}
            </Link>
          </div>
        </header>

        <div className="flex-1 flex flex-col xl:flex-row gap-6 p-4 sm:p-6 lg:p-8 w-full">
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
