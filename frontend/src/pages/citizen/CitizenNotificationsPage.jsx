import { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import {
  Button,
  Card,
  CardBody,
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../components/ui';
import { apiClient } from '../../services/apiClient';
import { useAuth } from '../../context/AuthContext';
import { getComplaintDetailPath } from '../../utils/roleRouting';

export function CitizenNotificationsPage() {
  const { user } = useAuth();
  const outletCtx = useOutletContext();
  const refreshUnreadCount = outletCtx?.refreshUnreadCount;
  const [notifications, setNotifications] = useState([]);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '15',
      });
      if (unreadOnly) params.set('unreadOnly', 'true');
      const res = await apiClient.get(`/notifications?${params.toString()}`);
      setNotifications(res?.data?.notifications || []);
      setMeta(res?.meta || { page: 1, totalPages: 1 });
      if (typeof refreshUnreadCount === 'function') {
        refreshUnreadCount(res?.data?.unreadCount || 0);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, unreadOnly, refreshUnreadCount]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    await apiClient.patch(`/notifications/${id}/read`);
    await loadNotifications();
  };

  const handleMarkAll = async () => {
    await apiClient.patch('/notifications/read-all');
    await loadNotifications();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
          <p className="mt-1 text-sm text-slate-600">
            Status updates, requests for information, and resolution alerts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={unreadOnly ? 'primary' : 'outline'}
            size="sm"
            onClick={() => {
              setUnreadOnly((prev) => !prev);
              setPage(1);
            }}
          >
            {unreadOnly ? 'Showing Unread' : 'Filter Unread'}
          </Button>
          <Button variant="outline" size="sm" onClick={handleMarkAll}>
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            Mark All Read
          </Button>
        </div>
      </div>

      {loading ? (
        <LoadingState message="Loading notifications..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadNotifications} />
      ) : notifications.length === 0 ? (
        <EmptyState
          title="No notifications"
          description={
            unreadOnly
              ? 'You have no unread notifications.'
              : 'Updates on your complaints will appear here.'
          }
        />
      ) : (
        <Card>
          <CardBody className="divide-y divide-slate-200 p-0">
            {notifications.map((n) => (
              <div
                key={n._id}
                className={`flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center ${
                  n.isRead ? 'bg-white' : 'bg-blue-50/50'
                }`}
              >
                <div className="flex items-start gap-3">
                  <Bell
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      n.isRead ? 'text-slate-400' : 'text-blue-700'
                    }`}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                    <p className="mt-0.5 text-sm text-slate-600">{n.message}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      {new Date(n.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {n.complaintId && (
                    <Button
                      to={getComplaintDetailPath(user?.role, n.complaintId)}
                      variant="outline"
                      size="sm"
                    >
                      Open Case
                    </Button>
                  )}
                  {!n.isRead && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleMarkRead(n._id)}
                    >
                      Mark Read
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardBody>

          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
            <span>
              Page {meta.page} of {meta.totalPages}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </Card>
      )}

      <p className="text-xs text-slate-500">
        Need to file a new report?{' '}
        <Link to="/citizen/report" className="font-medium text-blue-700 hover:underline">
          Open Report Form
        </Link>
      </p>
    </div>
  );
}
