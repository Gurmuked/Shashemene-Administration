import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Bell,
  Building2,
  ClipboardList,
  FilePlus2,
  FileText,
  History,
  Inbox,
  LayoutDashboard,
  LogOut,
  MapPinned,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  User,
  Users,
  X,
} from 'lucide-react';
import { Button } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/apiClient';

const NAV_BY_ROLE = {
  citizen: [
    { to: '/citizen/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/citizen/report', label: 'Report a Problem', icon: FilePlus2 },
    { to: '/citizen/complaints', label: 'My Complaints', icon: FileText },
    { to: '/citizen/track', label: 'Track Reference', icon: Search },
    { to: '/citizen/notifications', label: 'Notifications', icon: Bell },
    { to: '/citizen/profile', label: 'Profile & Security', icon: User },
  ],
  kebele_admin: [
    { to: '/kebele/dashboard', label: 'Kebele Dashboard', icon: LayoutDashboard },
    { to: '/kebele/complaints', label: 'Incoming Queue', icon: Inbox },
    { to: '/kebele/assignments', label: 'Assignments', icon: ClipboardList },
    { to: '/kebele/officers', label: 'Officers', icon: Users },
    { to: '/kebele/departments', label: 'Departments', icon: Building2 },
    { to: '/kebele/escalations', label: 'Escalations', icon: ArrowUpRight },
    { to: '/kebele/reports', label: 'Reports', icon: BarChart3 },
    { to: '/kebele/notifications', label: 'Notifications', icon: Bell },
    { to: '/kebele/profile', label: 'Profile & Security', icon: User },
  ],
  department_officer: [
    { to: '/officer/dashboard', label: 'Officer Dashboard', icon: LayoutDashboard },
    { to: '/officer/cases', label: 'Assigned Cases', icon: ClipboardList },
    { to: '/officer/notifications', label: 'Notifications', icon: Bell },
    { to: '/officer/profile', label: 'Profile & Security', icon: User },
  ],
  city_admin: [
    { to: '/city/dashboard', label: 'City Dashboard', icon: LayoutDashboard },
    { to: '/city/complaints', label: 'All Complaints', icon: FileText },
    { to: '/city/kebeles', label: 'Kebele Management', icon: MapPinned },
    { to: '/city/departments', label: 'Departments', icon: Building2 },
    { to: '/city/escalations', label: 'Escalation Center', icon: ArrowUpRight },
    { to: '/city/users', label: 'User Administration', icon: Users },
    { to: '/city/analytics', label: 'Analytics & Reports', icon: BarChart3 },
    { to: '/city/audit-logs', label: 'Audit Logs', icon: History },
    { to: '/city/config', label: 'Configuration', icon: Settings },
    { to: '/city/notifications', label: 'Notifications', icon: Bell },
    { to: '/city/profile', label: 'Profile & Security', icon: User },
  ],
  system_admin: [
    { to: '/system/dashboard', label: 'System Overview', icon: Activity },
    { to: '/system/users', label: 'User Administration', icon: Users },
    { to: '/system/audit-logs', label: 'Technical Logs', icon: History },
    { to: '/system/config', label: 'System Config', icon: Settings },
    { to: '/system/profile', label: 'Profile & Security', icon: User },
  ],
};

const ROLE_LABELS = {
  citizen: 'Citizen Portal',
  kebele_admin: 'Kebele Administration',
  department_officer: 'Department Officer',
  city_admin: 'City Administration',
  system_admin: 'System Administration',
};

export function PortalLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [liveToast, setLiveToast] = useState(null);

  useEffect(() => {
    let active = true;
    apiClient
      .get('/notifications?limit=1&unreadOnly=true')
      .then((res) => {
        if (active) setUnreadCount(res?.data?.unreadCount || 0);
      })
      .catch(() => {});

    if (typeof window === 'undefined' || navigator.userAgent?.includes('jsdom')) {
      return () => {
        active = false;
      };
    }

    const baseUrl = import.meta.env.VITE_API_BASE_URL || '';
    const socketOrigin = baseUrl.startsWith('http')
      ? new URL(baseUrl).origin
      : undefined;

    const socket = io(socketOrigin, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });

    socket.on('notification:new', (notif) => {
      if (!active) return;
      setUnreadCount((c) => c + 1);
      setLiveToast(notif);
    });

    return () => {
      active = false;
      socket.disconnect();
    };
  }, []);

  const navItems = NAV_BY_ROLE[user?.role] || [];

  const handleLogout = async () => {
    navigate('/login', { replace: true });
    await logout();
  };

  const navLinkClass = ({ isActive }) =>
    `flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-blue-700 text-white'
        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <a
        href="#portal-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-blue-700 focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-900 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              className="rounded-md p-1.5 text-slate-200 hover:bg-slate-800 lg:hidden"
              aria-label="Toggle portal menu"
            >
              {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <Link to="/" className="flex items-center gap-2">
              <ShieldCheck className="h-6 w-6 text-blue-400" aria-hidden="true" />
              <div>
                <p className="text-sm font-bold leading-tight">Shashemene SSCRCMS</p>
                <p className="text-xs text-slate-300">
                  {ROLE_LABELS[user?.role] || 'Portal'}
                </p>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            {user?.kebeleId?.name && (
              <span className="hidden rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-xs text-slate-200 sm:inline-block">
                {user.kebeleId.name}
              </span>
            )}
            <span className="hidden text-sm text-slate-200 md:inline">
              {user?.fullName}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="border-slate-600 bg-slate-800 text-white hover:bg-slate-700"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Sign Out</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-4 py-6 sm:px-6">
        <aside
          className={`${
            sidebarOpen ? 'block' : 'hidden'
          } w-full shrink-0 lg:block lg:w-60`}
        >
          <nav
            aria-label="Portal navigation"
            className="space-y-1 rounded-xl border border-slate-200 bg-white p-3 shadow-xs"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={navLinkClass}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {item.label}
                  </span>
                  {item.to.endsWith('/notifications') && unreadCount > 0 && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
                      {unreadCount}
                    </span>
                  )}
                </NavLink>
              );
            })}
            <div className="mt-3 border-t border-slate-200 pt-3">
              <Link
                to="/"
                className="block rounded-lg px-3 py-2 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                View Public Website
              </Link>
            </div>
          </nav>
        </aside>

        <main id="portal-main" className="min-w-0 flex-1">
          {liveToast && (
            <div
              role="status"
              className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm text-blue-950 no-print"
            >
              <div>
                <p className="font-semibold">{liveToast.title}</p>
                <p className="text-xs text-blue-800">{liveToast.message}</p>
              </div>
              <button
                type="button"
                onClick={() => setLiveToast(null)}
                className="text-xs font-medium text-blue-800 hover:underline"
              >
                Dismiss
              </button>
            </div>
          )}
          <Outlet context={{ refreshUnreadCount: setUnreadCount }} />
        </main>
      </div>
    </div>
  );
}
