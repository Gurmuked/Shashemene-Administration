import { useCallback, useEffect, useState } from 'react';
import { Megaphone } from 'lucide-react';
import {
  Button,
  Card,
  CardBody,
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../components/ui';
import { apiClient } from '../../services/apiClient';

export function PublicAnnouncementsPage() {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnnouncements = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get('/announcements/public');
      setAnnouncements(res?.data?.announcements || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements]);

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Public Announcements</h1>
        <p className="mt-1 text-sm text-slate-600">
          Verified notices published by Kebele administrations and Shashemene City
          Administration.
        </p>
      </div>

      {loading ? (
        <LoadingState message="Loading announcements..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadAnnouncements} />
      ) : announcements.length === 0 ? (
        <EmptyState
          title="No active public announcements"
          description="Published city and Kebele service notices will appear here."
          action={
            <Button to="/" variant="outline">
              Return Home
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {announcements.map((item) => (
            <Card key={item._id}>
              <CardBody className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Megaphone className="h-4 w-4 text-blue-700" aria-hidden="true" />
                    <h2 className="text-lg font-semibold text-slate-900">
                      {item.title}
                    </h2>
                  </div>
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-800">
                    {item.kebeleIds?.length
                      ? item.kebeleIds.map((k) => k.name).join(', ')
                      : 'Citywide'}
                  </span>
                </div>
                <p className="whitespace-pre-line text-sm text-slate-700">{item.body}</p>
                <p className="text-xs text-slate-500">
                  Published {new Date(item.startAt || item.createdAt).toLocaleDateString()}
                  {item.endAt
                    ? ` • Valid through ${new Date(item.endAt).toLocaleDateString()}`
                    : ''}
                </p>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
