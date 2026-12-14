import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  FilePlus2,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  User,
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

  useEffect(() => {
    let active = true;
    apiClient
      .get('/notifications?limit=1&unreadOnly=true')
      .then((res) => {
        if (active) setUnreadCount(res?.data?.unreadCount || 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const navItems = NAV_BY_ROLE[user?.role] || [];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-blue-700 text-white'
        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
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

        <main className="min-w-0 flex-1">
          <Outlet context={{ refreshUnreadCount: setUnreadCount }} />
        </main>
      </div>
    </div>
  );
}
