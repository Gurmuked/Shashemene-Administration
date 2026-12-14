import { useCallback, useEffect, useState } from 'react';
import {
  Button,
  Card,
  CardBody,
  EmptyState,
  ErrorState,
  LoadingState,
  inputBaseClasses,
} from '../../components/ui';
import { apiClient } from '../../services/apiClient';

export function CityAuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [actionFilter, setActionFilter] = useState('');
  const [targetType, setTargetType] = useState('');
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (actionFilter.trim()) params.set('action', actionFilter.trim());
      if (targetType) params.set('targetType', targetType);
      const res = await apiClient.get(`/audit-logs?${params.toString()}`);
      setLogs(res?.data?.logs || []);
      setMeta(res?.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, actionFilter, targetType]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Audit Logs</h1>
        <p className="mt-1 text-sm text-slate-600">
          Append-only administrative and security action trail ({meta.total} entries).
        </p>
      </div>

      <Card>
        <CardBody>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              aria-label="Filter by action"
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value);
                setPage(1);
              }}
              placeholder="Filter action (e.g. complaint.escalated, user.role_updated)"
              className={inputBaseClasses}
            />
            <select
              aria-label="Filter by target type"
              value={targetType}
              onChange={(e) => {
                setTargetType(e.target.value);
                setPage(1);
              }}
              className={inputBaseClasses}
            >
              <option value="">All Target Types</option>
              <option value="Complaint">Complaint</option>
              <option value="User">User</option>
              <option value="Kebele">Kebele</option>
              <option value="Department">Department</option>
              <option value="Category">Category</option>
              <option value="SystemSetting">SystemSetting</option>
              <option value="Announcement">Announcement</option>
            </select>
          </div>
        </CardBody>
      </Card>

      {loading ? (
        <LoadingState message="Loading audit trail..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadLogs} />
      ) : logs.length === 0 ? (
        <EmptyState title="No matching audit log entries" />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 font-semibold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Target</th>
                  <th className="px-4 py-3">Metadata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {logs.map((log) => (
                  <tr key={log._id}>
                    <td className="px-4 py-2.5 text-slate-500">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-slate-900">
                        {log.actorId?.fullName || 'System'}
                      </p>
                      <p className="text-slate-500">{log.actorId?.role}</p>
                    </td>
                    <td className="px-4 py-2.5 font-mono font-semibold text-blue-800">
                      {log.action}
                    </td>
                    <td className="px-4 py-2.5 text-slate-700">{log.targetType}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-600">
                      {JSON.stringify(log.metadata || {})}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
            <span>
              Page {meta.page} of {meta.totalPages}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={!meta.hasPrevPage}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!meta.hasNextPage}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
