import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Star } from 'lucide-react';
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

export function CitizenComplaintDetailPage() {
  const { id } = useParams();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Reply / additional details state
  const [replyText, setReplyText] = useState('');
  const [replyAddress, setReplyAddress] = useState('');
  const [replyError, setReplyError] = useState('');
  const [replySubmitting, setReplySubmitting] = useState(false);

  // Feedback state
  const [rating, setRating] = useState(5);
  const [resolutionConfirmed, setResolutionConfirmed] = useState(true);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackError, setFeedbackError] = useState('');
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);

  // Reopen state
  const [reopenReason, setReopenReason] = useState('');
  const [reopenError, setReopenError] = useState('');
  const [reopenConfirmOpen, setReopenConfirmOpen] = useState(false);
  const [reopenSubmitting, setReopenSubmitting] = useState(false);

  const [actionBanner, setActionBanner] = useState('');

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get(`/complaints/${id}`);
      setDetail(res.data);
      setReplyAddress(res.data?.complaint?.address || '');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleReplySubmit = async (e) => {
    e.preventDefault();
    setReplyError('');
    if (replyText.trim().length < 3) {
      setReplyError('Please enter your update or clarifying response.');
      return;
    }

    setReplySubmitting(true);
    try {
      await apiClient.patch(`/complaints/${id}`, {
        address: replyAddress.trim() || undefined,
        comment: replyText.trim(),
      });
      setReplyText('');
      setActionBanner('Your update has been recorded on the complaint timeline.');
      await loadDetail();
    } catch (err) {
      setReplyError(err.message);
    } finally {
      setReplySubmitting(false);
    }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    setFeedbackError('');
    setFeedbackSubmitting(true);
    try {
      await apiClient.post(`/complaints/${id}/feedback`, {
        rating: Number(rating),
        resolutionConfirmed,
        comment: feedbackComment.trim(),
      });
      setActionBanner('Thank you. Your resolution feedback has been submitted.');
      await loadDetail();
    } catch (err) {
      setFeedbackError(err.message);
    } finally {
      setFeedbackSubmitting(false);
    }
  };

  const handleReopenConfirm = async () => {
    setReopenError('');
    setReopenSubmitting(true);
    try {
      await apiClient.post(`/complaints/${id}/reopen`, {
        reason: reopenReason.trim(),
      });
      setReopenConfirmOpen(false);
      setReopenReason('');
      setActionBanner('Reopening request submitted for Kebele administrator review.');
      await loadDetail();
    } catch (err) {
      setReopenConfirmOpen(false);
      setReopenError(err.message);
    } finally {
      setReopenSubmitting(false);
    }
  };

  if (loading) return <LoadingState message="Loading complaint details..." />;
  if (error) return <ErrorState message={error} onRetry={loadDetail} />;

  const { complaint, timeline = [], feedback } = detail;
  const canReply = ['submitted', 'needs_information'].includes(complaint.status);
  const isResolvedOrClosed = ['resolved', 'closed'].includes(complaint.status);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-sm font-bold text-blue-700">
              {complaint.complaintNumber}
            </span>
            <StatusBadge status={complaint.status} />
            <PriorityBadge priority={complaint.priority} />
          </div>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            {complaint.title}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            {complaint.categoryId?.name} • {complaint.kebeleId?.name} • Submitted{' '}
            {new Date(complaint.createdAt).toLocaleString()}
          </p>
        </div>
        <Button to="/citizen/complaints" variant="outline" size="sm">
          Back to My Complaints
        </Button>
      </div>

      {actionBanner && <Alert variant="success">{actionBanner}</Alert>}

      {complaint.status === 'needs_information' && (
        <Alert variant="warning" title="Additional Information Requested">
          A reviewer requested clarifying information. Please submit your response below
          so review can continue.
        </Alert>
      )}

      {complaint.rejectionReason && (
        <Alert variant="error" title="Rejection Reason">
          {complaint.rejectionReason}
        </Alert>
      )}

      {complaint.resolutionNote && (
        <Alert variant="success" title="Resolution Note">
          {complaint.resolutionNote}
        </Alert>
      )}

      {complaint.reopenRequest?.status === 'pending' && (
        <Alert variant="info" title="Reopening Request Pending Review">
          Requested reason: {complaint.reopenRequest.reason}
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader title="Submitted Details" />
            <CardBody className="space-y-4 text-sm">
              <div>
                <p className="text-xs font-semibold uppercase text-slate-500">
                  Description
                </p>
                <p className="mt-1 whitespace-pre-line text-slate-800">
                  {complaint.description}
                </p>
              </div>
              <div className="grid gap-4 border-t border-slate-200 pt-3 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">
                    Written Location
                  </p>
                  <p className="mt-0.5 text-slate-800">{complaint.address}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">
                    Coordinates
                  </p>
                  <p className="mt-0.5 text-slate-800">
                    {complaint.location?.coordinates?.length === 2
                      ? `Lat ${complaint.location.coordinates[1]}, Lng ${complaint.location.coordinates[0]}`
                      : 'Not provided'}
                  </p>
                </div>
              </div>

              <LocationMapViewer
                coordinates={complaint.location?.coordinates}
                label={complaint.complaintNumber}
              />

              {complaint.attachments?.length > 0 && (
                <div className="border-t border-slate-200 pt-3">
                  <p className="mb-2 text-xs font-semibold uppercase text-slate-500">
                    Evidence Attachments ({complaint.attachments.length})
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {complaint.attachments.map((att) => (
                      <AuthenticatedAttachment
                        key={att._id}
                        complaintId={complaint._id}
                        attachment={att}
                      />
                    ))}
                  </div>
                </div>
              )}
            </CardBody>
          </Card>

          {canReply && (
            <Card>
              <CardHeader
                title={
                  complaint.status === 'needs_information'
                    ? 'Provide Requested Information'
                    : 'Add Clarifying Note'
                }
              />
              <CardBody>
                {replyError && (
                  <Alert variant="error" className="mb-4">
                    {replyError}
                  </Alert>
                )}
                <form onSubmit={handleReplySubmit} className="space-y-4">
                  <FormField id="reply-address" label="Updated Location / Landmark">
                    <input
                      id="reply-address"
                      type="text"
                      value={replyAddress}
                      onChange={(e) => setReplyAddress(e.target.value)}
                      className={inputBaseClasses}
                    />
                  </FormField>
                  <FormField id="reply-comment" label="Message to Reviewer" required>
                    <textarea
                      id="reply-comment"
                      rows={3}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Add clarifying details..."
                      className={inputBaseClasses}
                    />
                  </FormField>
                  <Button type="submit" disabled={replySubmitting}>
                    {replySubmitting ? 'Sending update...' : 'Send Update'}
                  </Button>
                </form>
              </CardBody>
            </Card>
          )}

          {isResolvedOrClosed && !feedback && (
            <Card>
              <CardHeader
                title="Citizen Feedback"
                subtitle="Let us know whether the issue was resolved satisfactorily."
              />
              <CardBody>
                {feedbackError && (
                  <Alert variant="error" className="mb-4">
                    {feedbackError}
                  </Alert>
                )}
                <form onSubmit={handleFeedbackSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <span className="block text-sm font-medium text-slate-800">
                      Rating (1 to 5)
                    </span>
                    <div className="flex gap-2">
                      {[1, 2, 3, 4, 5].map((value) => (
                        <button
                          key={value}
                          type="button"
                          onClick={() => setRating(value)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-sm font-medium ${
                            rating === value
                              ? 'border-blue-600 bg-blue-50 text-blue-800'
                              : 'border-slate-300 bg-white text-slate-700'
                          }`}
                        >
                          <Star
                            className={`h-4 w-4 ${
                              value <= rating ? 'fill-amber-400 text-amber-500' : 'text-slate-300'
                            }`}
                          />
                          {value}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={resolutionConfirmed}
                      onChange={(e) => setResolutionConfirmed(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-blue-700"
                    />
                    I confirm the reported service issue was addressed.
                  </label>

                  <FormField id="feedback-comment" label="Comments (Optional)">
                    <textarea
                      id="feedback-comment"
                      rows={3}
                      value={feedbackComment}
                      onChange={(e) => setFeedbackComment(e.target.value)}
                      className={inputBaseClasses}
                    />
                  </FormField>

                  <Button type="submit" variant="success" disabled={feedbackSubmitting}>
                    {feedbackSubmitting ? 'Submitting...' : 'Submit Feedback'}
                  </Button>
                </form>
              </CardBody>
            </Card>
          )}

          {feedback && (
            <Card>
              <CardHeader title="Submitted Feedback" />
              <CardBody className="space-y-1 text-sm">
                <p className="font-semibold text-slate-900">
                  Rating: {feedback.rating} / 5 • Resolution Confirmed:{' '}
                  {feedback.resolutionConfirmed ? 'Yes' : 'No'}
                </p>
                {feedback.comment && (
                  <p className="text-slate-600">{feedback.comment}</p>
                )}
              </CardBody>
            </Card>
          )}

          {isResolvedOrClosed && complaint.reopenRequest?.status !== 'pending' && (
            <Card>
              <CardHeader
                title="Request Reopening"
                subtitle="If the problem persists or recurred within the review window."
              />
              <CardBody className="space-y-4">
                {reopenError && <Alert variant="error">{reopenError}</Alert>}
                <FormField
                  id="reopen-reason"
                  label="Reason for Reopening"
                  required
                  hint="Minimum 10 characters explaining why further action is needed."
                >
                  <textarea
                    id="reopen-reason"
                    rows={3}
                    value={reopenReason}
                    onChange={(e) => setReopenReason(e.target.value)}
                    className={inputBaseClasses}
                  />
                </FormField>
                <Button
                  variant="outline"
                  onClick={() => {
                    if (reopenReason.trim().length < 10) {
                      setReopenError('Please enter at least 10 characters explaining the issue.');
                      return;
                    }
                    setReopenError('');
                    setReopenConfirmOpen(true);
                  }}
                >
                  Request Reopening
                </Button>
              </CardBody>
            </Card>
          )}
        </div>

        {/* Status Timeline */}
        <div className="lg:col-span-5">
          <Card>
            <CardHeader title="Status & Activity Timeline" />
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
                    {entry.actorId?.fullName && (
                      <p className="text-xs text-slate-500">
                        By {entry.actorId.fullName}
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
        open={reopenConfirmOpen}
        title="Confirm Reopening Request"
        description="This will send your reopening request to the Kebele administrator for review."
        confirmLabel="Submit Request"
        confirmVariant="primary"
        isBusy={reopenSubmitting}
        onConfirm={handleReopenConfirm}
        onCancel={() => setReopenConfirmOpen(false)}
      />
    </div>
  );
}
