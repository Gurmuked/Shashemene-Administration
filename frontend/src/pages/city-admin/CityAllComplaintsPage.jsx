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

export function CityAllComplaintsPage() {
  const [complaints, setComplaints] = useState([]);
  const [kebeles, setKebeles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [filters, setFilters] = useState({
    search: '',
    kebeleId: '',
    categoryId: '',
    status: '',
    page: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([apiClient.get('/city/kebeles'), apiClient.get('/categories')])
      .then(([kebRes, catRes]) => {
        setKebeles(kebRes?.data?.kebeles || []);
        setCategories(catRes?.data?.categories || []);
      })
      .catch(() => {});
  }, []);

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        page: String(filters.page),
        limit: '15',
      });
      if (filters.search.trim()) params.set('search', filters.search.trim());
      if (filters.kebeleId) params.set('kebeleId', filters.kebeleId);
      if (filters.categoryId) params.set('categoryId', filters.categoryId);
      if (filters.status) params.set('status', filters.status);

      const res = await apiClient.get(`/city/complaints?${params.toString()}`);
      setComplaints(res?.data?.complaints || []);
      setMeta(res?.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">All City Complaints</h1>
        <p className="mt-1 text-sm text-slate-600">
          Citywide search and oversight across all Kebeles ({meta.total} total).
        </p>
      </div>

      <Card>
        <CardBody>
          <div className="grid gap-3 md:grid-cols-5">
            <div className="relative md:col-span-2">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                aria-label="Search city complaints"
                value={filters.search}
                onChange={(e) =>
                  setFilters((p) => ({ ...p, search: e.target.value, page: 1 }))
                }
                placeholder="Search reference or title..."
                className={`${inputBaseClasses} pl-9`}
              />
            </div>

            <select
              aria-label="Filter by Kebele"
              value={filters.kebeleId}
              onChange={(e) =>
                setFilters((p) => ({ ...p, kebeleId: e.target.value, page: 1 }))
              }
              className={inputBaseClasses}
            >
              <option value="">All Kebeles</option>
              {kebeles.map((k) => (
                <option key={k._id} value={k._id}>
                  {k.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by Category"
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
              aria-label="Filter by Status"
              value={filters.status}
              onChange={(e) =>
                setFilters((p) => ({ ...p, status: e.target.value, page: 1 }))
              }
              className={inputBaseClasses}
            >
              <option value="">All Statuses</option>
              <option value="submitted">Submitted</option>
              <option value="under_review">Under Review</option>
              <option value="assigned">Assigned</option>
              <option value="in_progress">In Progress</option>
              <option value="escalated">Escalated</option>
              <option value="resolved">Resolved</option>
              <option value="reopened">Reopened</option>
              <option value="rejected">Rejected</option>
              <option value="closed">Closed</option>
            </select>
          </div>
        </CardBody>
      </Card>

      {loading ? (
        <LoadingState message="Loading citywide complaints..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadComplaints} />
      ) : complaints.length === 0 ? (
        <EmptyState title="No complaints match these filters" />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Complaint</th>
                  <th className="px-4 py-3">Kebele</th>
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
                        Inspect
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
