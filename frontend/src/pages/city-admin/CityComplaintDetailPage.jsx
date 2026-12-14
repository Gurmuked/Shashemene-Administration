import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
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

export function CityComplaintDetailPage() {
  const { id } = useParams();
  const [detail, setDetail] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [action, setAction] = useState('assign_city_department');
  const [departmentId, setDepartmentId] = useState('');
  const [comment, setComment] = useState('');
  const [banner, setBanner] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [detailRes, deptRes] = await Promise.all([
        apiClient.get(`/complaints/${id}`),
        apiClient.get('/city/departments'),
      ]);
      setDetail(detailRes.data);
      setDepartments(deptRes?.data?.departments || []);
      setDepartmentId(detailRes.data?.complaint?.departmentId?._id || '');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCoordinate = async (e) => {
    e.preventDefault();
    setBanner(null);
    setBusy(true);
    try {
      await apiClient.post(`/city/escalations/${id}/coordinate`, {
        action,
        departmentId: action === 'assign_city_department' ? departmentId || undefined : undefined,
        comment: comment.trim() || undefined,
      });
      setComment('');
      setBanner({ variant: 'success', text: 'City oversight decision recorded.' });
      await loadData();
    } catch (err) {
      setBanner({ variant: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState message="Loading case details..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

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
            {complaint.citizenId?.fullName}
          </p>
        </div>
        <Button to="/city/complaints" variant="outline" size="sm">
          Back to All Complaints
        </Button>
      </div>

      {banner && <Alert variant={banner.variant}>{banner.text}</Alert>}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader title="Case Information & Evidence" />
            <CardBody className="space-y-4 text-sm">
              <p className="whitespace-pre-line text-slate-800">{complaint.description}</p>
              <div className="border-t border-slate-200 pt-3">
                <p className="text-xs font-semibold uppercase text-slate-500">Address</p>
                <p>{complaint.address}</p>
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
            <CardHeader title="City Coordination & Oversight Action" />
            <CardBody>
              <form onSubmit={handleCoordinate} className="space-y-4">
                <FormField id="city-action" label="Action">
                  <select
                    id="city-action"
                    value={action}
                    onChange={(e) => setAction(e.target.value)}
                    className={inputBaseClasses}
                  >
                    <option value="assign_city_department">
                      Assign to City/Municipal Department
                    </option>
                    <option value="return_to_kebele">Return to Kebele for Action</option>
                    <option value="resolve">Mark Resolved</option>
                    <option value="reject">Reject with Reason</option>
                  </select>
                </FormField>

                {action === 'assign_city_department' && (
                  <FormField id="city-dept" label="Department">
                    <select
                      id="city-dept"
                      value={departmentId}
                      onChange={(e) => setDepartmentId(e.target.value)}
                      className={inputBaseClasses}
                    >
                      <option value="">-- Select Department --</option>
                      {departments
                        .filter((d) => d.isActive)
                        .map((d) => (
                          <option key={d._id} value={d._id}>
                            {d.name} ({d.scope})
                          </option>
                        ))}
                    </select>
                  </FormField>
                )}

                <FormField id="city-comment" label="Decision Note / Guidance" required>
                  <textarea
                    id="city-comment"
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    className={inputBaseClasses}
                  />
                </FormField>

                <Button type="submit" disabled={busy}>
                  {busy ? 'Recording...' : 'Record City Decision'}
                </Button>
              </form>
            </CardBody>
          </Card>
        </div>

        <div className="lg:col-span-5">
          <Card>
            <CardHeader title="Case History" />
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
