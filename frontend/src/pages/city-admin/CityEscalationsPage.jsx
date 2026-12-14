import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  PriorityBadge,
  StatusBadge,
} from '../../components/ui';
import { apiClient } from '../../services/apiClient';

export function CityEscalationsPage() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadEscalations = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get('/city/escalations');
      setComplaints(res?.data?.complaints || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEscalations();
  }, [loadEscalations]);

  if (loading) return <LoadingState message="Loading Escalation Center..." />;
  if (error) return <ErrorState message={error} onRetry={loadEscalations} />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">City Escalation Center</h1>
        <p className="mt-1 text-sm text-slate-600">
          Review, coordinate, assign to city departments, or return cases escalated by Kebele administrations.
        </p>
      </div>

      {complaints.length === 0 ? (
        <EmptyState
          title="No active escalations"
          description="Escalated complaints requiring citywide coordination will appear here."
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Title & Priority</th>
                  <th className="px-4 py-3">Origin Kebele</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {complaints.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-blue-700">
                      {c.complaintNumber}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{c.title}</p>
                      <PriorityBadge priority={c.priority} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {c.kebeleId?.name}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {c.categoryId?.name}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/city/complaints/${c._id}`}
                        className="font-medium text-blue-700 hover:underline"
                      >
                        Coordinate
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
