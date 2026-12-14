import { Button, Card, CardBody, StatusBadge } from '../../components/ui';
import { LIFECYCLE_STEPS } from '../../data/publicCatalog';

const STATUS_DESCRIPTIONS = [
  { status: 'submitted', text: 'Case received by the system with a unique reference.' },
  { status: 'under_review', text: 'Kebele Administrator is inspecting the complaint.' },
  { status: 'needs_information', text: 'Citizen was asked for clarification or extra details.' },
  { status: 'accepted', text: 'Complaint verified and accepted for action.' },
  { status: 'assigned', text: 'Assigned to a municipal department or officer.' },
  { status: 'in_progress', text: 'Investigation or field work is underway.' },
  { status: 'escalated', text: 'Forwarded to Shashemene City Administration.' },
  { status: 'resolved', text: 'Outcome recorded; awaiting citizen feedback or closure.' },
  { status: 'reopened', text: 'Reopened for further review after resolution.' },
  { status: 'rejected', text: 'Closed as invalid, duplicate, or out of scope with reason.' },
  { status: 'closed', text: 'Administrative workflow completed.' },
];

export function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">How It Works</h1>
          <p className="mt-1 text-sm text-slate-600">
            End-to-end complaint lifecycle from submission to verified closure.
          </p>
        </div>
        <Button to="/register">Create Citizen Account</Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {LIFECYCLE_STEPS.map((step) => (
          <Card key={step.step}>
            <CardBody className="space-y-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-blue-700 text-xs font-bold text-white">
                {step.step}
              </span>
              <h2 className="text-lg font-semibold text-slate-900">{step.title}</h2>
              <p className="text-sm leading-relaxed text-slate-600">
                {step.description}
              </p>
            </CardBody>
          </Card>
        ))}
      </div>

      <Card>
        <CardBody>
          <h2 className="text-lg font-semibold text-slate-900">
            Complaint Status Reference
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {STATUS_DESCRIPTIONS.map((item) => (
              <div
                key={item.status}
                className="flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3"
              >
                <div className="shrink-0 pt-0.5">
                  <StatusBadge status={item.status} />
                </div>
                <p className="text-xs leading-relaxed text-slate-700">{item.text}</p>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
