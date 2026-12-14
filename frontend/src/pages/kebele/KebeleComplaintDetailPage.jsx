import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  ConfirmModal,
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

export function KebeleComplaintDetailPage() {
  const { id } = useParams();
  const [detail, setDetail] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Review state
  const [decision, setDecision] = useState('accept');
  const [reviewText, setReviewText] = useState('');
  const [duplicateRef, setDuplicateRef] = useState('');

  // Assign state
  const [departmentId, setDepartmentId] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [assignNotes, setAssignNotes] = useState('');

  // Status / resolution state
  const [nextStatus, setNextStatus] = useState('resolved');
  const [statusComment, setStatusComment] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);

  // Escalate state
  const [escalateReason, setEscalateReason] = useState('');
  const [escalateConfirmOpen, setEscalateConfirmOpen] = useState(false);
  const [rejectConfirmOpen, setRejectConfirmOpen] = useState(false);

  const [banner, setBanner] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [detailRes, deptRes, officerRes] = await Promise.all([
        apiClient.get(`/complaints/${id}`),
        apiClient.get('/kebele/departments'),
        apiClient.get('/kebele/officers'),
      ]);
      setDetail(detailRes.data);
      setDepartments(deptRes?.data?.departments || []);
      setOfficers(officerRes?.data?.officers || []);
      setDepartmentId(detailRes.data?.complaint?.departmentId?._id || '');
      setAssignedTo(detailRes.data?.complaint?.assignedTo?._id || '');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const runAction = async (fn, successMsg) => {
    setBanner(null);
    setBusy(true);
    try {
      await fn();
      setBanner({ variant: 'success', text: successMsg });
      await loadData();
    } catch (err) {
      setBanner({ variant: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const executeReview = async () => {
    await runAction(
      () =>
        apiClient.post(`/complaints/${id}/review`, {
          decision,
          comment: reviewText.trim() || undefined,
          reason: reviewText.trim() || undefined,
          duplicateComplaintNumber:
            decision === 'duplicate' ? duplicateRef.trim() : undefined,
        }),
      'Review decision saved.'
    );
    setRejectConfirmOpen(false);
    setReviewText('');
  };

  const handleReviewSubmit = (e) => {
    e.preventDefault();
    if (decision === 'reject' || decision === 'duplicate') {
      setRejectConfirmOpen(true);
      return;
    }
    executeReview();
  };

  const handleAssignSubmit = (e) => {
    e.preventDefault();
    runAction(
      () =>
        apiClient.post(`/complaints/${id}/assign`, {
          departmentId: departmentId || undefined,
          assignedTo: assignedTo || undefined,
          notes: assignNotes.trim() || undefined,
        }),
      'Assignment updated.'
    );
  };

  const handleStatusSubmit = (e) => {
    e.preventDefault();
    runAction(
      () =>
        apiClient.post(`/complaints/${id}/status`, {
          status: nextStatus || undefined,
          comment: statusComment.trim(),
          isInternal: isInternalNote,
        }),
      'Status update recorded.'
    );
    setStatusComment('');
  };

  const executeEscalate = async () => {
    await runAction(
      () =>
        apiClient.post(`/complaints/${id}/escalate`, {
          reason: escalateReason.trim(),
        }),
      'Complaint escalated to Shashemene City Administration.'
    );
    setEscalateConfirmOpen(false);
    setEscalateReason('');
  };

  if (loading) return <LoadingState message="Loading complaint review workspace..." />;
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
            {complaint.categoryId?.name} • {complaint.kebeleId?.name} • Citizen:{' '}
            {complaint.citizenId?.fullName} ({complaint.citizenId?.phone || complaint.citizenId?.email})
          </p>
        </div>
        <Button to="/kebele/complaints" variant="outline" size="sm">
          Back to Queue
        </Button>
      </div>

      {banner && <Alert variant={banner.variant}>{banner.text}</Alert>}

      {complaint.reopenRequest?.status === 'pending' && (
        <Alert variant="warning" title="Pending Citizen Reopening Request">
          Reason: {complaint.reopenRequest.reason}
        </Alert>
      )}

      {complaint.resolutionRecommendedAt && (
        <Alert variant="info" title="Officer Recommended Resolution">
          {complaint.resolutionNote}
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader title="Complaint & Evidence" />
            <CardBody className="space-y-4 text-sm">
              <p className="whitespace-pre-line text-slate-800">
                {complaint.description}
              </p>
              <div className="grid gap-3 border-t border-slate-200 pt-3 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">
                    Address
                  </p>
                  <p className="text-slate-800">{complaint.address}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">
                    Current Assignment
                  </p>
                  <p className="text-slate-800">
                    {complaint.departmentId?.name || 'None'} /{' '}
                    {complaint.assignedTo?.fullName || 'Unassigned'}
                  </p>
                </div>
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

          {/* Review Decision */}
          <Card>
            <CardHeader title="1. Kebele Review Decision" />
            <CardBody>
              <form onSubmit={handleReviewSubmit} className="space-y-4">
                <FormField id="rev-decision" label="Review Decision">
                  <select
                    id="rev-decision"
                    value={decision}
                    onChange={(e) => setDecision(e.target.value)}
                    className={inputBaseClasses}
                  >
                    <option value="under_review">Mark Under Review</option>
                    <option value="accept">Accept Complaint</option>
                    <option value="request_info">Request Additional Information</option>
                    <option value="reject">Reject with Reason</option>
                    <option value="duplicate">Mark as Duplicate</option>
                    {complaint.reopenRequest?.status === 'pending' && (
                      <>
                        <option value="approve_reopen">Approve Reopening Request</option>
                        <option value="decline_reopen">Decline Reopening Request</option>
                      </>
                    )}
                  </select>
                </FormField>

                {decision === 'duplicate' && (
                  <FormField id="rev-dup" label="Original Complaint Reference" required>
                    <input
                      id="rev-dup"
                      type="text"
                      value={duplicateRef}
                      onChange={(e) => setDuplicateRef(e.target.value)}
                      placeholder="e.g. SHS-2026-DEV001"
                      className={inputBaseClasses}
                    />
                  </FormField>
                )}

                <FormField
                  id="rev-comment"
                  label={
                    ['reject', 'duplicate', 'request_info', 'decline_reopen'].includes(
                      decision
                    )
                      ? 'Reason / Message to Citizen (Required)'
                      : 'Review Note (Optional)'
                  }
                >
                  <textarea
                    id="rev-comment"
                    rows={2}
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    className={inputBaseClasses}
                  />
                </FormField>

                <Button type="submit" disabled={busy}>
                  Submit Review Decision
                </Button>
              </form>
            </CardBody>
          </Card>

          {/* Assignment */}
          <Card>
            <CardHeader title="2. Assign Department & Officer" />
            <CardBody>
              <form onSubmit={handleAssignSubmit} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField id="assign-dept" label="Department">
                    <select
                      id="assign-dept"
                      value={departmentId}
                      onChange={(e) => setDepartmentId(e.target.value)}
                      className={inputBaseClasses}
                    >
                      <option value="">-- Select Department --</option>
                      {departments.map((d) => (
                        <option key={d._id} value={d._id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </FormField>

                  <FormField id="assign-officer" label="Department Officer">
                    <select
                      id="assign-officer"
                      value={assignedTo}
                      onChange={(e) => setAssignedTo(e.target.value)}
                      className={inputBaseClasses}
                    >
                      <option value="">-- Select Officer --</option>
                      {officers
                        .filter((o) => o.isActive)
                        .map((o) => (
                          <option key={o._id} value={o._id}>
                            {o.fullName} ({o.activeCaseCount} active)
                          </option>
                        ))}
                    </select>
                  </FormField>
                </div>

                <FormField id="assign-notes" label="Assignment Instructions">
                  <input
                    id="assign-notes"
                    type="text"
                    value={assignNotes}
                    onChange={(e) => setAssignNotes(e.target.value)}
                    className={inputBaseClasses}
                  />
                </FormField>

                <Button type="submit" disabled={busy}>
                  Save Assignment
                </Button>
              </form>
            </CardBody>
          </Card>

          {/* Status Update / Resolution / Internal Note & Escalation */}
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader title="3. Update Status / Resolve" />
              <CardBody>
                <form onSubmit={handleStatusSubmit} className="space-y-3">
                  <FormField id="st-next" label="Target Status">
                    <select
                      id="st-next"
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value)}
                      className={inputBaseClasses}
                    >
                      <option value="">Note only (keep status)</option>
                      <option value="in_progress">In Progress</option>
                      <option value="resolved">Resolved</option>
                      <option value="closed">Closed</option>
                      <option value="reopened">Reopened</option>
                    </select>
                  </FormField>

                  <FormField id="st-comment" label="Note / Resolution Summary">
                    <textarea
                      id="st-comment"
                      rows={3}
                      value={statusComment}
                      onChange={(e) => setStatusComment(e.target.value)}
                      className={inputBaseClasses}
                    />
                  </FormField>

                  <label className="flex items-center gap-2 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={isInternalNote}
                      onChange={(e) => setIsInternalNote(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300"
                    />
                    Internal staff note (hidden from citizen)
                  </label>

                  <Button type="submit" variant="success" disabled={busy}>
                    Save Update
                  </Button>
                </form>
              </CardBody>
            </Card>

            <Card>
              <CardHeader title="4. Escalate to City Admin" />
              <CardBody className="space-y-3">
                <FormField id="esc-reason" label="Escalation Reason" required>
                  <textarea
                    id="esc-reason"
                    rows={4}
                    value={escalateReason}
                    onChange={(e) => setEscalateReason(e.target.value)}
                    placeholder="Explain why City Administration or external utility coordination is required..."
                    className={inputBaseClasses}
                  />
                </FormField>
                <Button
                  variant="danger"
                  disabled={busy || complaint.status === 'escalated'}
                  onClick={() => {
                    if (escalateReason.trim().length < 5) {
                      setBanner({
                        variant: 'error',
                        text: 'Provide an escalation reason (at least 5 characters).',
                      });
                      return;
                    }
                    setEscalateConfirmOpen(true);
                  }}
                >
                  Escalate Case
                </Button>
              </CardBody>
            </Card>
          </div>
        </div>

        {/* Full Audit/Status Timeline */}
        <div className="lg:col-span-5">
          <Card>
            <CardHeader title="Full Case Timeline" />
            <CardBody>
              <ol className="space-y-4 border-l-2 border-slate-200 pl-4">
                {timeline.map((entry) => (
                  <li key={entry._id} className="relative space-y-1">
                    <span className="absolute top-1.5 -left-[21px] h-2.5 w-2.5 rounded-full bg-blue-700" />
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={entry.newStatus} />
                      {entry.isInternal && (
                        <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-700">
                          Internal
                        </span>
                      )}
                      <span className="text-xs text-slate-500">
                        {new Date(entry.createdAt).toLocaleString()}
                      </span>
                    </div>
                    {entry.comment && (
                      <p className="text-sm text-slate-700">{entry.comment}</p>
                    )}
                    {entry.actorId?.fullName && (
                      <p className="text-xs text-slate-500">
                        {entry.actorId.fullName} ({entry.actorId.role})
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            </CardBody>
          </Card>
        </div>
      </div>

      <ConfirmModal
        open={rejectConfirmOpen}
        title="Confirm Complaint Rejection"
        description="Rejecting or marking this complaint duplicate will notify the citizen with the reason provided."
        confirmLabel="Confirm Rejection"
        isBusy={busy}
        onConfirm={executeReview}
        onCancel={() => setRejectConfirmOpen(false)}
      />

      <ConfirmModal
        open={escalateConfirmOpen}
        title="Confirm City Escalation"
        description="This complaint will be escalated to Shashemene City Administration for coordination."
        confirmLabel="Escalate Now"
        isBusy={busy}
        onConfirm={executeEscalate}
        onCancel={() => setEscalateConfirmOpen(false)}
      />
    </div>
  );
}
