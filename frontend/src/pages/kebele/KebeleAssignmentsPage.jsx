import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  StatusBadge,
} from '../../components/ui';
import { apiClient } from '../../services/apiClient';

export function KebeleAssignmentsPage() {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAssignments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get('/kebele/assignments');
      setAssignments(res?.data?.assignments || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAssignments();
  }, [loadAssignments]);

  if (loading) return <LoadingState message="Loading Kebele assignments..." />;
  if (error) return <ErrorState message={error} onRetry={loadAssignments} />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Assignments</h1>
        <p className="mt-1 text-sm text-slate-600">
          Active and historical complaint assignments inside your Kebele.
        </p>
      </div>

      {assignments.length === 0 ? (
        <EmptyState
          title="No assignments recorded yet"
          description="Assignments appear here once you assign complaints to departments or officers."
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Complaint</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Officer</th>
                  <th className="px-4 py-3">Assignment State</th>
                  <th className="px-4 py-3">Case Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {assignments.map((a) => (
                  <tr key={a._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <Link
                        to={`/kebele/complaints/${a.complaintId?._id}`}
                        className="font-mono text-xs font-semibold text-blue-700 hover:underline"
                      >
                        {a.complaintId?.complaintNumber}
                      </Link>
                      <p className="text-xs text-slate-700">{a.complaintId?.title}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {a.departmentId?.name || 'N/A'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {a.assignedTo?.fullName || 'Department queue'}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium uppercase text-slate-700">
                      {a.status}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={a.complaintId?.status} />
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
