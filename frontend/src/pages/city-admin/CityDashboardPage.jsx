import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  ErrorState,
  LoadingState,
  PriorityBadge,
  StatusBadge,
} from '../../components/ui';
import { apiClient } from '../../services/apiClient';
import {
  CategoryBarChart,
  KebeleComparisonChart,
} from '../../components/charts/AnalyticsCharts';

export function CityDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get('/city/dashboard');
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

  if (loading) return <LoadingState message="Loading citywide dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={loadDashboard} />;

  const summary = data?.summary || {};
  const kebeleComparison = data?.kebeleComparison || [];
  const categories = data?.categoryBreakdown || [];
  const recent = data?.recentComplaints || [];

  const kpis = [
    { label: 'Total City Complaints', value: data?.totalComplaints ?? 0 },
    { label: 'Awaiting Review', value: summary.awaitingReview ?? 0 },
    { label: 'Active / In Progress', value: summary.assignedAndInProgress ?? 0 },
    { label: 'Escalated Cases', value: summary.escalatedCount ?? 0 },
    { label: 'Resolution Rate', value: `${summary.resolutionRatePercent ?? 0}%` },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Shashemene City Administration Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Citywide oversight across all Kebeles, escalations, and service categories.
          </p>
        </div>
        <div className="flex gap-2">
          <Button to="/city/escalations" variant="outline">
            Escalation Center
          </Button>
          <Button to="/city/complaints">All Complaints</Button>
        </div>
      </div>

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
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader title="Kebele Comparison Chart" />
            <CardBody>
              <KebeleComparisonChart data={kebeleComparison} />
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Kebele Workload Comparison" />
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-2.5">Kebele</th>
                    <th className="px-4 py-2.5 text-right">Total</th>
                    <th className="px-4 py-2.5 text-right">Open</th>
                    <th className="px-4 py-2.5 text-right">Escalated</th>
                    <th className="px-4 py-2.5 text-right">Resolved</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {kebeleComparison.map((row) => (
                    <tr key={row.kebeleId}>
                      <td className="px-4 py-2.5 font-medium text-slate-900">
                        {row.name}
                      </td>
                      <td className="px-4 py-2.5 text-right">{row.total}</td>
                      <td className="px-4 py-2.5 text-right text-amber-700">{row.open}</td>
                      <td className="px-4 py-2.5 text-right text-orange-700">
                        {row.escalated}
                      </td>
                      <td className="px-4 py-2.5 text-right text-green-700">
                        {row.resolved}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader title="Category Totals" />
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
            <CardHeader title="Latest Citywide Activity" />
            <CardBody>
              <div className="divide-y divide-slate-200">
                {recent.slice(0, 5).map((c) => (
                  <Link
                    key={c._id}
                    to={`/city/complaints/${c._id}`}
                    className="flex items-center justify-between py-2.5 hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-xs font-semibold text-blue-700">
                          {c.complaintNumber}
                        </span>
                        <StatusBadge status={c.status} />
                        <PriorityBadge priority={c.priority} />
                      </div>
                      <p className="mt-0.5 truncate text-xs font-medium text-slate-900">
                        {c.title}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </Link>
                ))}
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
