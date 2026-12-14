import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, FilePlus2, ArrowRight } from 'lucide-react';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  ErrorState,
  LoadingState,
  PriorityBadge,
  StatusBadge,
} from '../../components/ui';
import { apiClient } from '../../services/apiClient';
import { useAuth } from '../../context/AuthContext';

export function CitizenDashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get('/complaints/my/summary');
      setSummary(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  if (loading) return <LoadingState message="Loading your citizen dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={loadSummary} />;

  const counts = summary?.counts || {};
  const recentComplaints = summary?.recentComplaints || [];
  const recentNotifications = summary?.recentNotifications || [];

  const statCards = [
    { label: 'Submitted', value: counts.submitted ?? 0, tone: 'border-slate-200' },
    { label: 'Under Review', value: counts.underReview ?? 0, tone: 'border-amber-200' },
    { label: 'In Progress', value: counts.inProgress ?? 0, tone: 'border-blue-200' },
    { label: 'Resolved / Closed', value: counts.resolved ?? 0, tone: 'border-green-200' },
    { label: 'Reopened', value: counts.reopened ?? 0, tone: 'border-amber-300' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome, {user?.fullName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track your active service complaints and Kebele updates.
          </p>
        </div>
        <Button to="/citizen/report">
          <FilePlus2 className="h-4 w-4" aria-hidden="true" />
          Report a Problem
        </Button>
      </div>

      {/* Live DB summary counters (FR-004) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {statCards.map((card) => (
          <Card key={card.label} className={`border-l-4 ${card.tone}`}>
            <CardBody className="py-4">
              <p className="text-xs font-medium text-slate-500">{card.label}</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{card.value}</p>
            </CardBody>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <Card>
            <CardHeader
              title="Recent Complaints"
              subtitle={`Total submitted: ${counts.total ?? 0}`}
              action={
                <Button to="/citizen/complaints" variant="outline" size="sm">
                  View all
                </Button>
              }
            />
            <CardBody>
              {recentComplaints.length === 0 ? (
                <EmptyState
                  title="No complaints submitted yet"
                  description="When you submit a service issue, its status timeline and reference number will appear here."
                  action={<Button to="/citizen/report">Submit your first report</Button>}
                />
              ) : (
                <div className="divide-y divide-slate-200">
                  {recentComplaints.map((c) => (
                    <Link
                      key={c._id}
                      to={`/citizen/complaints/${c._id}`}
                      className="flex flex-col justify-between gap-2 py-3.5 transition-colors hover:bg-slate-50 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-blue-700">
                            {c.complaintNumber}
                          </span>
                          <StatusBadge status={c.status} />
                          <PriorityBadge priority={c.priority} />
                        </div>
                        <p className="mt-1 truncate text-sm font-medium text-slate-900">
                          {c.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          {c.categoryId?.name} • {c.kebeleId?.name}
                        </p>
                      </div>
                      <ArrowRight
                        className="hidden h-4 w-4 shrink-0 text-slate-400 sm:block"
                        aria-hidden="true"
                      />
                    </Link>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </div>

        <div className="lg:col-span-4">
          <Card>
            <CardHeader
              title="Notifications"
              subtitle={`${summary?.unreadNotifications ?? 0} unread`}
              action={
                <Button to="/citizen/notifications" variant="ghost" size="sm">
                  See all
                </Button>
              }
            />
            <CardBody>
              {recentNotifications.length === 0 ? (
                <div className="flex flex-col items-center py-6 text-center text-sm text-slate-500">
                  <Bell className="mb-2 h-6 w-6 text-slate-400" aria-hidden="true" />
                  No notifications yet.
                </div>
              ) : (
                <ul className="space-y-3">
                  {recentNotifications.map((n) => (
                    <li
                      key={n._id}
                      className={`rounded-lg border p-3 text-xs ${
                        n.isRead
                          ? 'border-slate-200 bg-white text-slate-600'
                          : 'border-blue-200 bg-blue-50/60 text-slate-900'
                      }`}
                    >
                      <p className="font-semibold">{n.title}</p>
                      <p className="mt-0.5 text-slate-600">{n.message}</p>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
