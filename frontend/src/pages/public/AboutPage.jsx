import { Card, CardBody } from '../../components/ui';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">About SSCRCMS</h1>
        <p className="mt-2 text-base text-slate-600">
          The Shashemene Smart Citizen Reporting and Complaint Management System
          centralizes public-service reporting across Kebele administrations and
          Shashemene City Administration.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardBody className="space-y-2">
            <h2 className="text-lg font-semibold text-slate-900">
              Two-Level Governance Model
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Complaints are routed first to the selected Kebele administration where
              authorized Kebele staff verify details and assign local departments or
              officers. Issues requiring citywide coordination or external utility
              referral are escalated cleanly to Shashemene City Administration.
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="space-y-2">
            <h2 className="text-lg font-semibold text-slate-900">
              Accountability & Privacy
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Every status transition, assignment, rejection reason, and escalation is
              preserved in an append-only audit trail. Citizen phone numbers, emails, and
              private case attachments are strictly restricted to authorized roles.
            </p>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardBody className="space-y-2">
          <h2 className="text-lg font-semibold text-slate-900">Scope Notice</h2>
          <p className="text-sm leading-relaxed text-slate-600">
            This platform tracks and routes local infrastructure and service complaints. It
            does not directly control utility provider systems, process online payments or
            fines, or replace emergency response lines.
          </p>
        </CardBody>
      </Card>
    </div>
  );
}
