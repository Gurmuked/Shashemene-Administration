import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import {
  Alert,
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
import { CategoryBarChart } from '../../components/charts/AnalyticsCharts';

export function KebeleDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get('/kebele/dashboard');
      setData(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) return <LoadingState message="Loading Kebele dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={loadDashboard} />;

  const summary = data?.summary || {};
  const recent = data?.recentComplaints || [];
  const categories = data?.categoryBreakdown || [];
  const statuses = data?.countsByStatus || {};

  const kpis = [
    { label: 'Total Complaints', value: data?.totalComplaints ?? 0 },
    { label: 'Awaiting Review', value: summary.awaitingReview ?? 0 },
    { label: 'Assigned / In Progress', value: summary.assignedAndInProgress ?? 0 },
    { label: 'Escalated to City', value: summary.escalatedCount ?? 0 },
    { label: 'Resolved / Closed', value: summary.resolvedAndClosed ?? 0 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Kebele Dashboard ({user?.kebeleId?.name || 'Assigned Scope'})
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Local queue overview, status distribution, and recent submissions.
          </p>
        </div>
        <Button to="/kebele/complaints">Open Incoming Queue</Button>
      </div>

      {!summary.slaConfigured && (
        <Alert variant="info">
          Overdue counters remain inactive until City Administration approves official
          service-level targets (per SRS §13.3).
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpis.map((item) => (
          <Card key={item.label}>
            <CardBody className="py-4">
              <p className="text-xs font-medium text-slate-500">{item.label}</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{item.value}</p>
            </CardBody>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Card>
            <CardHeader
              title="Recent Kebele Complaints"
              action={
                <Button to="/kebele/complaints" variant="outline" size="sm">
                  View Queue
                </Button>
              }
            />
            <CardBody>
              {recent.length === 0 ? (
                <EmptyState
                  title="No complaints in this Kebele yet"
                  description="Complaints submitted for your Kebele will appear here."
                />
              ) : (
                <div className="divide-y divide-slate-200">
                  {recent.map((c) => (
                    <Link
                      key={c._id}
                      to={`/kebele/complaints/${c._id}`}
                      className="flex items-center justify-between gap-3 py-3 hover:bg-slate-50"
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
                          {c.categoryId?.name} •{' '}
                          {c.assignedTo?.fullName
                            ? `Assigned: ${c.assignedTo.fullName}`
                            : 'Unassigned'}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                    </Link>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader title="Category Breakdown" />
            <CardBody className="space-y-4">
              <CategoryBarChart data={categories} />
              {categories.length > 0 && (
                <ul className="space-y-1.5 border-t border-slate-200 pt-3 text-xs">
                  {categories.map((cat) => (
                    <li
                      key={cat.name}
                      className="flex items-center justify-between text-slate-700"
                    >
                      <span>{cat.name}</span>
                      <span className="font-semibold text-slate-900">{cat.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Status Distribution" />
            <CardBody>
              <div className="flex flex-wrap gap-2">
                {Object.entries(statuses).map(([statusKey, count]) => (
                  <div
                    key={statusKey}
                    className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                  >
                    <StatusBadge status={statusKey} />
                    <span className="font-bold text-slate-900">{count}</span>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
