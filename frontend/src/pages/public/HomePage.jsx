import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, FileText, MapPin, Shield } from 'lucide-react';
import { Alert, Button, Card, CardBody } from '../../components/ui';
import { useLocale } from '../../context/LocaleContext';
import { useAuth } from '../../context/AuthContext';
import { getRoleHomePath } from '../../utils/roleRouting';
import { LIFECYCLE_STEPS, SERVICE_CATEGORIES } from '../../data/publicCatalog';
import { apiClient } from '../../services/apiClient';

export function HomePage() {
  const { t } = useLocale();
  const { user, isAuthenticated } = useAuth();
  const [systemStatus, setSystemStatus] = useState({ state: 'checking', db: null });
  const [publicSummary, setPublicSummary] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.allSettled([apiClient.get('/health'), apiClient.get('/public/summary')]).then(
      ([healthRes, summaryRes]) => {
        if (!active) return;
        if (healthRes.status === 'fulfilled') {
          setSystemStatus({
            state: 'online',
            db: healthRes.value?.data?.database || 'unknown',
          });
        } else {
          setSystemStatus({ state: 'offline', db: null });
        }

        if (summaryRes.status === 'fulfilled') {
          setPublicSummary(summaryRes.value?.data || null);
        }
      }
    );
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {/* Hero section */}
      <section className="bg-slate-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/30 bg-blue-500/15 px-3 py-1 text-xs font-medium text-blue-200">
                <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                {t('home.badge')}
              </span>

              <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
                {t('home.heroTitle')}
              </h1>

              <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                {t('home.heroDescription')}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Button
                  to={
                    isAuthenticated
                      ? user.role === 'citizen'
                        ? '/citizen/report'
                        : getRoleHomePath(user.role)
                      : '/register'
                  }
                  size="lg"
                >
                  {t('home.primaryCta')}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button
                  to="/track"
                  variant="outline"
                  size="lg"
                  className="border-slate-600 bg-slate-800 text-white hover:bg-slate-700"
                >
                  {t('home.secondaryCta')}
                </Button>
                <Button
                  to="/login"
                  variant="ghost"
                  size="lg"
                  className="text-slate-200 hover:bg-slate-800 hover:text-white"
                >
                  {t('nav.login')}
                </Button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <Card className="border-slate-700 bg-slate-800/80 text-slate-100">
                <CardBody className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-700 pb-3">
                    <h2 className="text-sm font-semibold text-white">
                      System Readiness
                    </h2>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        systemStatus.state === 'online'
                          ? 'bg-green-500/20 text-green-300'
                          : systemStatus.state === 'checking'
                            ? 'bg-amber-500/20 text-amber-200'
                            : 'bg-slate-700 text-slate-300'
                      }`}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                      {systemStatus.state === 'online'
                        ? `API Online (DB: ${systemStatus.db})`
                        : systemStatus.state === 'checking'
                          ? 'Checking API...'
                          : 'API Offline'}
                    </span>
                  </div>

                  <ul className="space-y-3 text-sm text-slate-300">
                    <li className="flex items-start gap-2.5">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" aria-hidden="true" />
                      <span>
                        <strong className="text-white">Kebele Routing:</strong> Every
                        report maps directly to your assigned Kebele (dev sample Kebele
                        01–08) before escalation if needed.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <FileText className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" aria-hidden="true" />
                      <span>
                        <strong className="text-white">Unique Reference:</strong> Each
                        submission generates a non-guessable tracking code like{' '}
                        <code className="rounded bg-slate-900 px-1.5 py-0.5 text-xs text-blue-200">
                          SHS-2026-XXXXXX
                        </code>
                        .
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-400" aria-hidden="true" />
                      <span>
                        <strong className="text-white">Live Database Statistics:</strong>{' '}
                        {publicSummary
                          ? `${publicSummary.totalComplaints} reported cases, ${publicSummary.resolvedComplaints} resolved across ${publicSummary.activeKebeles} active Kebeles.`
                          : 'Verified counts load directly from MongoDB when connected.'}
                      </span>
                    </li>
                  </ul>
                </CardBody>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Service Categories overview */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              {t('home.categoriesHeading')}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Select the category matching the problem so Kebele and City teams can route
              it accurately.
            </p>
          </div>
          <Button to="/categories" variant="outline" size="sm">
            View all category details
          </Button>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICE_CATEGORIES.map((category) => {
            const Icon = category.icon;
            return (
              <Card key={category.slug} className="transition-shadow hover:shadow-sm">
                <CardBody className="space-y-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">
                    {category.name}
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-600">
                    {category.examples}
                  </p>
                </CardBody>
              </Card>
            );
          })}
        </div>
      </section>

      {/* How it works summary */}
      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold text-slate-900">
              {t('home.howItWorksHeading')}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              A structured, auditable workflow from submission through resolution and
              citizen feedback.
            </p>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {LIFECYCLE_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-slate-200 bg-slate-50 p-5"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-blue-700 text-sm font-bold text-white">
                  {item.step}
                </span>
                <h3 className="mt-3 text-base font-semibold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Announcements preview */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <Alert variant="info" title="Public Announcements & City Notices">
          Approved public notices from Kebele administrations and Shashemene City
          Administration will appear on the{' '}
          <a href="/announcements" className="font-semibold underline">
            Announcements
          </a>{' '}
          page once seeded and published in Phase 5.
        </Alert>
      </section>
    </div>
  );
}
