import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, X, ShieldCheck, Globe, TriangleAlert } from 'lucide-react';
import { Button } from '../components/ui';
import { useLocale } from '../context/LocaleContext';
import { useAuth } from '../context/AuthContext';
import { getRoleHomePath } from '../utils/roleRouting';

export function PublicLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { locale, setLocale, languages, t } = useLocale();
  const { user, isAuthenticated } = useAuth();

  const navItems = [
    { to: '/', label: t('nav.home'), end: true },
    { to: '/about', label: t('nav.about') },
    { to: '/how-it-works', label: t('nav.howItWorks') },
    { to: '/categories', label: t('nav.categories') },
    { to: '/announcements', label: t('nav.announcements') },
    { to: '/track', label: t('nav.track') },
    { to: '/help', label: t('nav.help') },
  ];

  const linkClass = ({ isActive }) =>
    `rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-slate-800 text-white'
        : 'text-slate-200 hover:bg-slate-800/70 hover:text-white'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-blue-700 focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        {t('common.skipToContent')}
      </a>
      {/* Non-emergency civic notice bar (SRS §5.4) */}
      <div className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-xs text-amber-950">
        <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 text-center">
          <TriangleAlert className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <span>{t('home.emergencyBanner')}</span>
        </div>
      </div>

      {/* Primary navigation bar */}
      <header className="sticky top-0 z-40 bg-slate-900 text-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-bold leading-tight tracking-tight">
                {t('brand.shortName')}
              </p>
              <p className="hidden text-xs text-slate-300 sm:block">
                {t('brand.subtitle')}
              </p>
            </div>
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-2.5 lg:flex">
            <label htmlFor="desktop-locale" className="sr-only">
              Select Language
            </label>
            <div className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-2 py-1">
              <Globe className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
              <select
                id="desktop-locale"
                value={locale}
                onChange={(e) => setLocale(e.target.value)}
                className="bg-transparent text-xs text-slate-100 focus:outline-none"
              >
                {languages.map((lang) => (
                  <option key={lang.code} value={lang.code} className="bg-slate-900 text-white">
                    {lang.nativeLabel}
                  </option>
                ))}
              </select>
            </div>

            {isAuthenticated ? (
              <Button to={getRoleHomePath(user.role)} size="sm">
                Open Portal
              </Button>
            ) : (
              <>
                <Button
                  to="/login"
                  variant="outline"
                  size="sm"
                  className="border-slate-600 bg-slate-800 text-white hover:bg-slate-700"
                >
                  {t('nav.login')}
                </Button>
                <Button to="/register" size="sm">
                  {t('nav.register')}
                </Button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex items-center justify-center rounded-md p-2 text-slate-200 hover:bg-slate-800 lg:hidden"
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {/* Mobile drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-800 bg-slate-900 px-4 py-3 lg:hidden">
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileMenuOpen(false)}
                  className={linkClass}
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="mt-3 flex flex-col gap-2 border-t border-slate-800 pt-3">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>Language</span>
                <select
                  aria-label="Select Language"
                  value={locale}
                  onChange={(e) => setLocale(e.target.value)}
                  className="rounded border border-slate-700 bg-slate-800 px-2 py-1 text-slate-100"
                >
                  {languages.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.nativeLabel}
                    </option>
                  ))}
                </select>
              </div>
              {isAuthenticated ? (
                <Button
                  to={getRoleHomePath(user.role)}
                  size="sm"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Open Portal
                </Button>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    to="/login"
                    variant="outline"
                    size="sm"
                    onClick={() => setMobileMenuOpen(false)}
                    className="border-slate-600 bg-slate-800 text-white hover:bg-slate-700"
                  >
                    {t('nav.login')}
                  </Button>
                  <Button
                    to="/register"
                    size="sm"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {t('nav.register')}
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main id="main-content" className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-slate-900 text-slate-300">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3 lg:px-8">
          <div>
            <p className="text-sm font-semibold text-white">{t('brand.fullName')}</p>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              {t('common.languageNote')}
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Quick Links</p>
            <ul className="mt-2 space-y-1.5 text-xs">
              <li><Link to="/how-it-works" className="hover:text-white">How Reporting Works</Link></li>
              <li><Link to="/categories" className="hover:text-white">Complaint Categories</Link></li>
              <li><Link to="/track" className="hover:text-white">Track by Reference</Link></li>
              <li><Link to="/help" className="hover:text-white">Help, FAQs & Privacy</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Governance & Scope</p>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              Two-level workflow across Kebele administrations (sample dev Kebele 01–08)
              and Shashemene City Administration. Personal contact details are never exposed
              in public views.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
