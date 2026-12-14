import { useCallback, useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  ErrorState,
  FormField,
  LoadingState,
  inputBaseClasses,
} from '../../components/ui';
import { API_BASE_URL, apiClient } from '../../services/apiClient';
import {
  CategoryBarChart,
  KebeleComparisonChart,
  TrendBarChart,
} from '../../components/charts/AnalyticsCharts';

export function CityAnalyticsPage() {
  const [kebeles, setKebeles] = useState([]);
  const [kebeleId, setKebeleId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient
      .get('/city/kebeles')
      .then((res) => setKebeles(res?.data?.kebeles || []))
      .catch(() => {});
  }, []);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (kebeleId) params.set('kebeleId', kebeleId);
      if (from) params.set('from', from);
      if (to) params.set('to', to);
      const res = await apiClient.get(`/city/reports?${params.toString()}`);
      setReport(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [kebeleId, from, to]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const handleExportCsv = () => {
    const params = new URLSearchParams({ format: 'csv' });
    if (kebeleId) params.set('kebeleId', kebeleId);
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    window.open(`${API_BASE_URL}/city/reports?${params.toString()}`, '_blank');
  };

  if (loading) return <LoadingState message="Computing citywide analytics..." />;
  if (error) return <ErrorState message={error} onRetry={loadAnalytics} />;

  const summary = report?.summary || {};
  const comparison = report?.kebeleComparison || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Citywide Analytics & Reports
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Cross-Kebele performance comparisons, category distributions, and PII-safe CSV exports.
          </p>
        </div>
        <div className="flex gap-2 no-print">
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="h-4 w-4" aria-hidden="true" />
            Print / PDF
          </Button>
          <Button variant="outline" onClick={handleExportCsv}>
            <Download className="h-4 w-4" aria-hidden="true" />
            Export City CSV
          </Button>
        </div>
      </div>

      <Card>
        <CardBody>
          <div className="grid gap-4 sm:grid-cols-4 sm:items-end">
            <FormField id="ana-keb" label="Kebele Filter">
              <select
                id="ana-keb"
                value={kebeleId}
                onChange={(e) => setKebeleId(e.target.value)}
                className={inputBaseClasses}
              >
                <option value="">All Kebeles</option>
                {kebeles.map((k) => (
                  <option key={k._id} value={k._id}>
                    {k.name}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField id="ana-from" label="From Date">
              <input
                id="ana-from"
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className={inputBaseClasses}
              />
            </FormField>
            <FormField id="ana-to" label="To Date">
              <input
                id="ana-to"
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className={inputBaseClasses}
              />
            </FormField>
            <Button
              variant="outline"
              onClick={() => {
                setKebeleId('');
                setFrom('');
                setTo('');
              }}
            >
              Clear Filters
            </Button>
          </div>
        </CardBody>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardBody className="py-4">
            <p className="text-xs text-slate-500">Total Complaints</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {report?.totalComplaints ?? 0}
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="py-4">
            <p className="text-xs text-slate-500">Resolution Rate</p>
            <p className="mt-1 text-2xl font-bold text-green-700">
              {summary.resolutionRatePercent ?? 0}%
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="py-4">
            <p className="text-xs text-slate-500">Avg Resolution Time</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {summary.averageResolutionHours !== null &&
              summary.averageResolutionHours !== undefined
                ? `${summary.averageResolutionHours} hrs`
                : 'N/A'}
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="py-4">
            <p className="text-xs text-slate-500">Average Feedback Rating</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {summary.averageRating ? `${summary.averageRating} / 5` : 'No ratings'}
            </p>
          </CardBody>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Complaints by Category" />
          <CardBody>
            <CategoryBarChart data={report?.categoryBreakdown || []} />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Daily Submission vs. Resolution Trend" />
          <CardBody>
            <TrendBarChart data={report?.dailyTrend || []} />
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader title="Kebele Workload Chart" />
        <CardBody>
          <KebeleComparisonChart data={comparison} />
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Kebele Comparison" />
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
              {comparison.map((row) => (
                <tr key={row.kebeleId}>
                  <td className="px-4 py-2.5 font-medium text-slate-900">{row.name}</td>
                  <td className="px-4 py-2.5 text-right">{row.total}</td>
                  <td className="px-4 py-2.5 text-right">{row.open}</td>
                  <td className="px-4 py-2.5 text-right">{row.escalated}</td>
                  <td className="px-4 py-2.5 text-right">{row.resolved}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
