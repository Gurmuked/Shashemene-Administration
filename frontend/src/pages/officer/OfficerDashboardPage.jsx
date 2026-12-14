import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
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

export function OfficerDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get('/officer/dashboard');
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

  if (loading) return <LoadingState message="Loading Officer dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={loadDashboard} />;

  const counts = data?.counts || {};
  const recent = data?.recentAssigned || [];

  const cards = [
    { label: 'Total Assigned', value: counts.totalAssigned ?? 0 },
    { label: 'Newly Assigned', value: counts.assigned ?? 0 },
    { label: 'In Progress', value: counts.inProgress ?? 0 },
    { label: 'Resolved / Closed', value: counts.resolved ?? 0 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Officer Workspace ({user?.fullName})
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            View cases assigned to you, log field updates, upload resolution evidence,
            and submit resolution recommendations.
          </p>
        </div>
        <Button to="/officer/cases">View All Assigned Cases</Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Card key={c.label}>
            <CardBody className="py-4">
              <p className="text-xs font-medium text-slate-500">{c.label}</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{c.value}</p>
            </CardBody>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader title="Recent Assigned Cases" />
        <CardBody>
          {recent.length === 0 ? (
            <EmptyState
              title="No assigned cases yet"
              description="Cases assigned to you by a Kebele or City Administrator will appear here."
            />
          ) : (
            <div className="divide-y divide-slate-200">
              {recent.map((c) => (
                <Link
                  key={c._id}
                  to={`/officer/cases/${c._id}`}
                  className="flex items-center justify-between gap-3 py-3.5 hover:bg-slate-50"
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
                      {c.kebeleId?.name} • {c.categoryId?.name}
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
  );
}
