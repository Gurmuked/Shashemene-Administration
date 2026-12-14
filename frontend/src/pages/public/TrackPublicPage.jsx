import { useState } from 'react';
import { Search } from 'lucide-react';
import {
  Alert,
  Button,
  Card,
  CardBody,
  FormField,
  PriorityBadge,
  StatusBadge,
  inputBaseClasses,
} from '../../components/ui';
import { apiClient } from '../../services/apiClient';

export function TrackPublicPage() {
  const [reference, setReference] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [apiError, setApiError] = useState('');
  const [tracking, setTracking] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleaned = reference.trim().toUpperCase();
    if (!/^SHS-\d{4}-[A-Z0-9]{4,16}$/.test(cleaned)) {
      setFieldError('Enter a valid complaint reference format such as SHS-2026-DEV001.');
      setTracking(null);
      return;
    }
    setFieldError('');
    setApiError('');
    setLoading(true);
    try {
      const res = await apiClient.get(`/complaints/track/${encodeURIComponent(cleaned)}`);
      setTracking(res?.data?.tracking || null);
    } catch (err) {
      setTracking(null);
      setApiError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Track a Complaint</h1>
        <p className="mt-1 text-sm text-slate-600">
          Look up limited non-personal status progress using your unique complaint
          reference number. Personal details and attachments remain private.
        </p>
      </div>

      <Card>
        <CardBody>
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <FormField
              id="complaint-reference"
              label="Complaint Reference Number"
              required
              hint="Format: SHS-YYYY-XXXXXX (case-insensitive)"
              error={fieldError}
            >
              <input
                id="complaint-reference"
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="e.g. SHS-2026-DEV001"
                className={inputBaseClasses}
                aria-invalid={Boolean(fieldError)}
              />
            </FormField>

            <Button type="submit" disabled={loading} className="w-full sm:w-auto">
              <Search className="h-4 w-4" aria-hidden="true" />
              {loading ? 'Checking...' : 'Check Status'}
            </Button>
          </form>

          {apiError && (
            <div className="mt-5">
              <Alert variant="error">{apiError}</Alert>
            </div>
          )}

          {tracking && (
            <div className="mt-6 space-y-4 border-t border-slate-200 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-base font-bold text-blue-700">
                  {tracking.complaintNumber}
                </span>
                <div className="flex items-center gap-2">
                  <StatusBadge status={tracking.status} />
                  <PriorityBadge priority={tracking.priority} />
                </div>
              </div>

              <div className="grid gap-3 rounded-lg bg-slate-50 p-3.5 text-xs sm:grid-cols-3">
                <div>
                  <span className="text-slate-500">Category</span>
                  <p className="font-medium text-slate-900">
                    {tracking.category?.name || 'N/A'}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Kebele</span>
                  <p className="font-medium text-slate-900">
                    {tracking.kebele?.name || 'N/A'}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Last Updated</span>
                  <p className="font-medium text-slate-900">
                    {new Date(tracking.updatedAt).toLocaleString()}
                  </p>
                </div>
              </div>

              {Array.isArray(tracking.timeline) && tracking.timeline.length > 0 && (
                <div>
                  <h2 className="mb-2 text-sm font-semibold text-slate-900">
                    Public Status History
                  </h2>
                  <ol className="space-y-3 border-l-2 border-slate-200 pl-4">
                    {tracking.timeline.map((event, idx) => (
                      <li key={idx} className="space-y-0.5 text-xs">
                        <div className="flex items-center gap-2">
                          <StatusBadge status={event.newStatus} />
                          <span className="text-slate-500">
                            {new Date(event.createdAt).toLocaleString()}
                          </span>
                        </div>
                        {event.comment && (
                          <p className="text-slate-700">{event.comment}</p>
                        )}
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
