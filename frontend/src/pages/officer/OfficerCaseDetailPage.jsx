import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Upload } from 'lucide-react';
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  ErrorState,
  FormField,
  LoadingState,
  PriorityBadge,
  StatusBadge,
  inputBaseClasses,
} from '../../components/ui';
import { AuthenticatedAttachment } from '../../components/complaints/AuthenticatedAttachment';
import { LocationMapViewer } from '../../components/maps/LeafletMap';
import { apiClient } from '../../services/apiClient';

export function OfficerCaseDetailPage() {
  const { id } = useParams();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [actionMode, setActionMode] = useState('progress');
  const [comment, setComment] = useState('');
  const [files, setFiles] = useState([]);
  const [banner, setBanner] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get(`/complaints/${id}`);
      setDetail(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBanner(null);

    const payload = new FormData();
    payload.append('comment', comment.trim());

    if (actionMode === 'start') {
      payload.append('status', 'in_progress');
    } else if (actionMode === 'recommend') {
      payload.append('recommendResolution', 'true');
    } else if (actionMode === 'escalate') {
      payload.append('requestEscalation', 'true');
    }

    for (const file of files) {
      payload.append('attachments', file);
    }

    setSubmitting(true);
    try {
      await apiClient.post(`/complaints/${id}/status`, payload);
      setComment('');
      setFiles([]);
      setBanner({
        variant: 'success',
        text: 'Case update and evidence recorded successfully.',
      });
      await loadDetail();
    } catch (err) {
      setBanner({ variant: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState message="Loading assigned case..." />;
  if (error) return <ErrorState message={error} onRetry={loadDetail} />;

  const { complaint, timeline = [] } = detail;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-bold text-blue-700">
              {complaint.complaintNumber}
            </span>
            <StatusBadge status={complaint.status} />
            <PriorityBadge priority={complaint.priority} />
          </div>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">{complaint.title}</h1>
          <p className="mt-1 text-xs text-slate-500">
            {complaint.kebeleId?.name} • {complaint.categoryId?.name} • Reporter:{' '}
            {complaint.citizenId?.fullName || 'Resident'}
          </p>
        </div>
        <Button to="/officer/cases" variant="outline" size="sm">
          Back to Cases
        </Button>
      </div>

      {banner && <Alert variant={banner.variant}>{banner.text}</Alert>}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader title="Case Details & Evidence" />
            <CardBody className="space-y-4 text-sm">
              <p className="whitespace-pre-line text-slate-800">
                {complaint.description}
              </p>
              <div className="border-t border-slate-200 pt-3">
                <p className="text-xs font-semibold uppercase text-slate-500">
                  Location
                </p>
                <p className="text-slate-800">{complaint.address}</p>
              </div>
              <LocationMapViewer
                coordinates={complaint.location?.coordinates}
                label={complaint.complaintNumber}
              />
              {complaint.attachments?.length > 0 && (
                <div className="grid gap-3 border-t border-slate-200 pt-3 sm:grid-cols-2">
                  {complaint.attachments.map((att) => (
                    <AuthenticatedAttachment
                      key={att._id}
                      complaintId={complaint._id}
                      attachment={att}
                    />
                  ))}
                </div>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Field Progress & Resolution Recommendation" />
            <CardBody>
              <form onSubmit={handleSubmit} className="space-y-4">
                <FormField id="off-action" label="Action">
                  <select
                    id="off-action"
                    value={actionMode}
                    onChange={(e) => setActionMode(e.target.value)}
                    className={inputBaseClasses}
                  >
                    <option value="start">Mark In Progress</option>
                    <option value="progress">Add Progress Note</option>
                    <option value="recommend">Submit Resolution Recommendation</option>
                    <option value="escalate">Request Escalation to Kebele Admin</option>
                  </select>
                </FormField>

                <FormField id="off-comment" label="Notes / Resolution Summary" required>
                  <textarea
                    id="off-comment"
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Document inspection findings, repairs completed, or blockers..."
                    className={inputBaseClasses}
                  />
                </FormField>

                <div>
                  <label
                    htmlFor="off-files"
                    className="mb-1.5 block text-sm font-medium text-slate-800"
                  >
                    Attach Resolution / Field Evidence (Optional)
                  </label>
                  <label
                    htmlFor="off-files"
                    className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-sm text-slate-700 hover:bg-slate-100"
                  >
                    <Upload className="h-4 w-4" aria-hidden="true" />
                    {files.length > 0
                      ? `${files.length} file(s) selected`
                      : 'Upload evidence photos (JPEG/PNG/WEBP)'}
                    <input
                      id="off-files"
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => setFiles(Array.from(e.target.files || []))}
                      className="sr-only"
                    />
                  </label>
                </div>

                <Button type="submit" disabled={submitting}>
                  {submitting ? 'Saving...' : 'Submit Officer Update'}
                </Button>
              </form>
            </CardBody>
          </Card>
        </div>

        <div className="lg:col-span-5">
          <Card>
            <CardHeader title="Case Timeline" />
            <CardBody>
              <ol className="space-y-4 border-l-2 border-slate-200 pl-4">
                {timeline.map((entry) => (
                  <li key={entry._id} className="relative space-y-1">
                    <span className="absolute top-1.5 -left-[21px] h-2.5 w-2.5 rounded-full bg-blue-700" />
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={entry.newStatus} />
                      <span className="text-xs text-slate-500">
                        {new Date(entry.createdAt).toLocaleString()}
                      </span>
                    </div>
                    {entry.comment && (
                      <p className="text-sm text-slate-700">{entry.comment}</p>
                    )}
                  </li>
                ))}
              </ol>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
