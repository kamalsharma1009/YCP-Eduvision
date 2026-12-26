import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  BookOpen,
  ChevronRight,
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
      { to: '/teacher/coding-exams', label: 'Coding Lab', icon: Code2 },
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
    { to: '/coding', label: 'Coding Lab', icon: Code2 },
    { to: '/marketplace', label: 'Marketplace', icon: ShoppingBag },
    { to: '/announcements', label: 'Announcements', icon: Megaphone },
  ];
}

function getBreadcrumbLabel(pathname) {
  const map = {
    '/student/dashboard': 'Student Dashboard',
    '/student/classes': 'Classes & Subjects',
    '/student/records': 'Academic Records',
    '/assignments': 'Assignments',
    '/coding': 'Coding Lab',
    '/marketplace': 'Student Marketplace',
    '/marketplace/wishlist': 'Saved Wishlist',
    '/announcements': 'Announcements',
    '/teacher/dashboard': 'Faculty Dashboard',
    '/teacher/classes': 'Classes & Subjects',
    '/teacher/assignments': 'Assignment Management',
    '/teacher/assignments/new': 'Create Assignment',
    '/teacher/assignments/review': 'Evaluation Workspace',
    '/teacher/coding-exams': 'Coding Lab Management',
    '/admin/dashboard': 'Admin Overview',
    '/admin/users': 'User Management',
    '/admin/academics': 'Academic Structure',
    '/admin/moderation': 'Marketplace Moderation',
    '/admin/audit-logs': 'Audit Logs',
    '/notifications': 'Notifications',
    '/settings': 'Profile & Settings',
    '/help': 'Help & Guide',
  };
  if (map[pathname]) return map[pathname];
  if (pathname.startsWith('/assignments/')) return 'Assignment Details';
  if (pathname.startsWith('/coding/')) return 'Coding Workspace';
  if (pathname.startsWith('/marketplace/')) return 'Listing Details';
  return 'Workspace';
}

const MIN_WIDTH = 200;
const MAX_WIDTH = 330;
const COLLAPSED_WIDTH = 78;

export function AppShell({
  children,
  rightPanel,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search courses, assignments, listings...',
  topActions,
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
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
      return saved >= MIN_WIDTH && saved <= MAX_WIDTH ? saved : 256;
    } catch {
      return 256;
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
  const pageTitle = getBreadcrumbLabel(location.pathname);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#EAE8F4] text-charcoal flex">
      {/* Dark #171717 Collapsible & Draggable Desktop Sidebar */}
      <aside
        style={{ width: collapsed ? COLLAPSED_WIDTH : sidebarWidth }}
        className={cn(
          'hidden lg:flex flex-col justify-between shrink-0 bg-[#171717] text-white py-5 px-3.5 sticky top-0 h-screen select-none',
          !isDragging && 'transition-[width] duration-200 ease-out'
        )}
      >
        <div className="flex-1 min-h-0 flex flex-col gap-5 overflow-y-auto overflow-x-hidden pr-0.5">
          {/* Brand + Collapse Button */}
          <div className={cn('flex items-center', collapsed ? 'flex-col gap-3' : 'justify-between px-1')}>
            <Link to="/" title="YCP EduVision" className="shrink-0">
              <Logo compact={collapsed} dark />
            </Link>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="flex h-8 w-8 items-center justify-center rounded-xl text-white/70 hover:bg-white/10 hover:text-white transition shrink-0"
            >
              {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>
          </div>

          {!collapsed && (
            <div className="px-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/80">
                <span className="h-1.5 w-1.5 rounded-full bg-[#D8FF50]" />
                {user?.role === 'TEACHER' ? 'Faculty Workspace' : user?.role === 'ADMIN' ? 'Admin Console' : 'Student Workspace'}
              </span>
            </div>
          )}

          {/* Navigation */}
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
                        ? 'bg-[#D8FF50] text-[#171717] font-semibold shadow-soft'
                        : 'text-white/75 hover:bg-white/10 hover:text-white'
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

        {/* Bottom Controls */}
        <div className="space-y-1 pt-3 border-t border-white/10">
          <Link
            to="/help"
            title={collapsed ? 'Help & Guide' : undefined}
            className={cn(
              'flex items-center rounded-2xl text-white/70 hover:bg-white/10 hover:text-white transition font-medium',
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
              'flex items-center rounded-2xl text-white/70 hover:bg-white/10 hover:text-white transition font-medium whitespace-nowrap',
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
              'flex items-center rounded-2xl text-white/70 hover:bg-red-500/20 hover:text-red-300 transition font-medium w-full',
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
              'flex items-center rounded-2xl bg-white/[0.07] border border-white/10 mt-2 hover:bg-white/15 transition',
              collapsed ? 'justify-center p-1 mx-auto w-fit' : 'gap-3 p-2.5'
            )}
          >
            <img
              src={user?.avatarUrl || `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(user?.fullName || 'YCP')}`}
              alt={user?.fullName}
              className="h-9 w-9 rounded-full object-cover border border-white/20 shrink-0"
            />
            {!collapsed && (
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">{user?.fullName}</p>
                <p className="text-[11px] text-white/60 truncate">{user?.role}</p>
              </div>
            )}
          </Link>
        </div>

        {/* Drag-to-resize Handle */}
        <div
          onMouseDown={startDragging}
          title="Drag to resize sidebar"
          className="absolute top-0 right-0 h-full w-1.5 cursor-col-resize hover:bg-[#D8FF50]/40 active:bg-[#D8FF50]/70 transition-colors z-20"
        />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-72 bg-[#171717] text-white h-full p-5 flex flex-col justify-between shadow-card">
            <div>
              <div className="flex items-center justify-between mb-6">
                <Logo dark />
                <button onClick={() => setMobileOpen(false)} className="p-2 rounded-xl text-white/70 hover:bg-white/10">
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
                          isActive ? 'bg-[#D8FF50] text-[#171717] font-semibold' : 'text-white/80 hover:bg-white/10'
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
            <div className="border-t border-white/10 pt-4 space-y-2">
              <Link
                to="/settings"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-3 rounded-2xl px-3.5 py-2 text-sm text-white/80 hover:bg-white/10"
              >
                <Settings className="h-4 w-4" /> Profile &amp; Settings
              </Link>
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2 text-sm text-red-300 hover:bg-red-500/20"
              >
                <LogOut className="h-4 w-4" /> Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area on Lavender-Grey #EAE8F4 Canvas */}
      <div className="flex-1 flex flex-col min-w-0 p-2 sm:p-4 lg:p-5">
        {/* Mobile Top Bar */}
        <header className="lg:hidden flex items-center justify-between px-4 py-3 mb-2 rounded-2xl bg-white border border-[#EAEAEA] shadow-soft sticky top-2 z-30">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(true)} className="p-2 rounded-xl bg-[#EAE8F4] text-charcoal">
              <Menu className="h-5 w-5" />
            </button>
            <Logo />
          </div>
          <div className="flex items-center gap-2">
            <Link to="/notifications" className="relative p-2 rounded-xl bg-[#EAE8F4]">
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-red-500" />}
            </Link>
          </div>
        </header>

        {/* Large White Rounded Workspace */}
        <div className="flex-1 rounded-3xl lg:rounded-[28px] bg-white border border-[#EAEAEA] shadow-card flex flex-col overflow-hidden">
          {/* Desktop Top Workspace Bar */}
          <div className="hidden lg:flex items-center justify-between gap-4 px-7 py-4 border-b border-[#EAEAEA] bg-white">
            <div className="flex items-center gap-2 text-xs text-muted">
              <span className="font-semibold text-charcoal">YCP EduVision</span>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="font-medium text-charcoal/80">{pageTitle}</span>
            </div>

            <div className="flex items-center gap-3">
              {onSearchChange && (
                <div className="relative w-72">
                  <Search className="h-4 w-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={searchValue}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder={searchPlaceholder}
                    className="w-full h-9 rounded-2xl border border-[#EAEAEA] bg-[#EAE8F4]/50 pl-10 pr-4 text-xs focus:outline-none focus:ring-2 focus:ring-[#171717]/10"
                  />
                </div>
              )}

              {topActions}

              <Link
                to="/notifications"
                title="Notifications"
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#EAEAEA] bg-white hover:bg-[#EAE8F4]/60 transition"
              >
                <Bell className="h-4 w-4 text-charcoal" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#171717] px-1 text-[10px] font-bold text-[#D8FF50]">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Link>

              <Link
                to="/settings"
                className="flex items-center gap-2 rounded-2xl border border-[#EAEAEA] bg-[#EAE8F4]/40 px-2.5 py-1 hover:bg-[#EAE8F4]/80 transition"
              >
                <img
                  src={user?.avatarUrl || `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(user?.fullName || 'U')}`}
                  alt={user?.fullName}
                  className="h-7 w-7 rounded-full object-cover"
                />
                <span className="text-xs font-semibold text-charcoal max-w-[120px] truncate">{user?.fullName}</span>
              </Link>
            </div>
          </div>

          {/* Mobile Search Bar */}
          {onSearchChange && (
            <div className="lg:hidden px-4 pt-4">
              <div className="relative">
                <Search className="h-4 w-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchValue}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full h-10 rounded-2xl border border-[#EAEAEA] bg-[#EAE8F4]/50 pl-10 pr-4 text-sm focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* Workspace Body + Optional Contextual Right Panel */}
          <div className="flex-1 flex flex-col xl:flex-row gap-6 p-4 sm:p-6 lg:p-7">
            <main className="flex-1 min-w-0 space-y-6">{children}</main>

            {rightPanel && (
              <aside className="w-full xl:w-[320px] shrink-0">
                <div className="rounded-3xl bg-[#EAE8F4]/60 border border-[#EAEAEA] p-5 space-y-5 xl:sticky xl:top-6">
                  {rightPanel}
                </div>
              </aside>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
