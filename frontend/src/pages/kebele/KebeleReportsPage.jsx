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
import { CategoryBarChart, TrendBarChart } from '../../components/charts/AnalyticsCharts';

export function KebeleReportsPage() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (from) params.set('from', from);
      if (to) params.set('to', to);
      const res = await apiClient.get(`/kebele/reports?${params.toString()}`);
      setReport(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleExportCsv = () => {
    const params = new URLSearchParams({ format: 'csv' });
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    window.open(`${API_BASE_URL}/kebele/reports?${params.toString()}`, '_blank');
  };

  if (loading) return <LoadingState message="Generating Kebele report..." />;
  if (error) return <ErrorState message={error} onRetry={loadReport} />;

  const summary = report?.summary || {};
  const categories = report?.categoryBreakdown || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Kebele Analytics & Reports</h1>
          <p className="mt-1 text-sm text-slate-600">
            Date-filtered Kebele complaint processing metrics and PII-safe CSV export.
          </p>
        </div>
        <div className="flex gap-2 no-print">
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="h-4 w-4" aria-hidden="true" />
            Print / PDF
          </Button>
          <Button variant="outline" onClick={handleExportCsv}>
            <Download className="h-4 w-4" aria-hidden="true" />
            Export CSV
          </Button>
        </div>
      </div>

      <Card>
        <CardBody>
          <div className="grid gap-4 sm:grid-cols-3 sm:items-end">
            <FormField id="rep-from" label="From Date">
              <input
                id="rep-from"
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className={inputBaseClasses}
              />
            </FormField>
            <FormField id="rep-to" label="To Date">
              <input
                id="rep-to"
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className={inputBaseClasses}
              />
            </FormField>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setFrom('');
                  setTo('');
                }}
              >
                Reset Dates
              </Button>
            </div>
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
            <p className="text-xs text-slate-500">Citizen Rating</p>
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
            <CategoryBarChart data={categories} />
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
        <CardHeader title="Breakdown by Category" />
        <CardBody>
          {categories.length === 0 ? (
            <p className="text-sm text-slate-500">No records in selected period.</p>
          ) : (
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead>
                <tr className="text-xs font-semibold uppercase text-slate-500">
                  <th className="py-2">Category</th>
                  <th className="py-2 text-right">Count</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {categories.map((cat) => (
                  <tr key={cat.name}>
                    <td className="py-2.5 font-medium text-slate-900">{cat.name}</td>
                    <td className="py-2.5 text-right font-semibold">{cat.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
