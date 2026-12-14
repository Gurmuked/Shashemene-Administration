import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  ErrorState,
  LoadingState,
} from '../../components/ui';
import { apiClient } from '../../services/apiClient';

export function SystemDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get('/system/overview');
      setData(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  if (loading) return <LoadingState message="Loading system overview..." />;
  if (error) return <ErrorState message={error} onRetry={loadOverview} />;

  const { health = {}, collectionCounts = {}, recentTechnicalLogs = [] } = data || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            System Administration & Operations
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Technical platform health, integration readiness, and least-privilege audit logs.
          </p>
        </div>
        <div className="flex gap-2">
          <Button to="/system/users" variant="outline">
            User Accounts
          </Button>
          <Button to="/system/config">System Settings</Button>
        </div>
      </div>

      <Alert variant="info" title="Least-Privilege Access Policy (SRS §3.1)">
        System Administrators maintain configuration, technical health, and account
        support. Direct access to private citizen complaint contents is restricted by
        server policy.
      </Alert>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardBody className="py-4">
            <p className="text-xs text-slate-500">Database Status</p>
            <p className="mt-1 text-xl font-bold uppercase text-green-700">
              {health.databaseStatus || 'unknown'}
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="py-4">
            <p className="text-xs text-slate-500">Environment / Node</p>
            <p className="mt-1 text-xl font-bold text-slate-900">
              {health.environment} ({health.nodeVersion})
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="py-4">
            <p className="text-xs text-slate-500">Storage / Email / SMS</p>
            <p className="mt-1 text-sm font-semibold text-slate-800">
              {health.integrations?.cloudinary} / {health.integrations?.email} /{' '}
              {health.integrations?.sms}
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="py-4">
            <p className="text-xs text-slate-500">Total Users / Kebeles</p>
            <p className="mt-1 text-xl font-bold text-slate-900">
              {collectionCounts.users ?? 0} / {collectionCounts.kebeles ?? 0}
            </p>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Recent Technical & Security Events"
          action={
            <Button to="/system/audit-logs" variant="outline" size="sm">
              Full Technical Logs
            </Button>
          }
        />
        <CardBody className="divide-y divide-slate-200 p-0">
          {recentTechnicalLogs.length === 0 ? (
            <p className="p-5 text-sm text-slate-500">No recent technical log entries.</p>
          ) : (
            recentTechnicalLogs.map((log) => (
              <div
                key={log._id}
                className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-xs"
              >
                <div>
                  <span className="font-mono font-semibold text-blue-800">
                    {log.action}
                  </span>{' '}
                  <span className="text-slate-600">
                    on {log.targetType} by {log.actorId?.fullName || 'System'}
                  </span>
                </div>
                <span className="text-slate-400">
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            ))
          )}
        </CardBody>
      </Card>
    </div>
  );
}
