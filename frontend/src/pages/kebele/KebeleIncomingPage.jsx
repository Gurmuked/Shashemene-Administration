import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import {
  Button,
  Card,
  CardBody,
  EmptyState,
  ErrorState,
  LoadingState,
  PriorityBadge,
  StatusBadge,
  inputBaseClasses,
} from '../../components/ui';
import { apiClient } from '../../services/apiClient';

const STATUS_OPTIONS = [
  'submitted',
  'under_review',
  'needs_information',
  'accepted',
  'assigned',
  'in_progress',
  'escalated',
  'resolved',
  'reopened',
  'rejected',
  'closed',
];

export function KebeleIncomingPage() {
  const [complaints, setComplaints] = useState([]);
  const [categories, setCategories] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    priority: '',
    categoryId: '',
    sort: 'newest',
    page: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient
      .get('/categories')
      .then((res) => setCategories(res?.data?.categories || []))
      .catch(() => {});
  }, []);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        page: String(filters.page),
        limit: '12',
        sort: filters.sort,
      });
      if (filters.search.trim()) params.set('search', filters.search.trim());
      if (filters.status) params.set('status', filters.status);
      if (filters.priority) params.set('priority', filters.priority);
      if (filters.categoryId) params.set('categoryId', filters.categoryId);

      const res = await apiClient.get(`/kebele/complaints?${params.toString()}`);
      setComplaints(res?.data?.complaints || []);
      setMeta(res?.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Incoming Complaints Queue</h1>
        <p className="mt-1 text-sm text-slate-600">
          Review, prioritize, assign, and manage complaints inside your Kebele scope ({meta.total} total).
        </p>
      </div>

      <Card>
        <CardBody>
          <div className="grid gap-3 md:grid-cols-5">
            <div className="relative md:col-span-2">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                aria-label="Search complaints"
                value={filters.search}
                onChange={(e) =>
                  setFilters((p) => ({ ...p, search: e.target.value, page: 1 }))
                }
                placeholder="Search reference or title..."
                className={`${inputBaseClasses} pl-9`}
              />
            </div>

            <select
              aria-label="Filter by status"
              value={filters.status}
              onChange={(e) =>
                setFilters((p) => ({ ...p, status: e.target.value, page: 1 }))
              }
              className={inputBaseClasses}
            >
              <option value="">All Statuses</option>
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st.replace(/_/g, ' ')}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by category"
              value={filters.categoryId}
              onChange={(e) =>
                setFilters((p) => ({ ...p, categoryId: e.target.value, page: 1 }))
              }
              className={inputBaseClasses}
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort complaints"
              value={filters.sort}
              onChange={(e) =>
                setFilters((p) => ({ ...p, sort: e.target.value, page: 1 }))
              }
              className={inputBaseClasses}
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="priority">Highest Priority</option>
            </select>
          </div>
        </CardBody>
      </Card>

      {loading ? (
        <LoadingState message="Loading Kebele queue..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadQueue} />
      ) : complaints.length === 0 ? (
        <EmptyState
          title="No matching complaints"
          description="Try adjusting your search filters."
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Title & Priority</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Assigned To</th>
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
                      <div className="mt-1 flex items-center gap-2">
                        <PriorityBadge priority={c.priority} />
                        {c.reopenRequest?.status === 'pending' && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-900">
                            Reopen Pending
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {c.categoryId?.name}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {c.assignedTo?.fullName || c.departmentId?.name || 'Unassigned'}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/kebele/complaints/${c._id}`}
                        className="font-medium text-blue-700 hover:underline"
                      >
                        Review
                      </Link>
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
                onClick={() => setFilters((p) => ({ ...p, page: p.page - 1 }))}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!meta.hasNextPage}
                onClick={() => setFilters((p) => ({ ...p, page: p.page + 1 }))}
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
