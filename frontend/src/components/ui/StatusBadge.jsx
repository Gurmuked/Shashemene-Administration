const STATUS_STYLES = {
  submitted: {
    label: 'Submitted',
    classes: 'bg-slate-100 text-slate-800 border-slate-300',
  },
  under_review: {
    label: 'Under Review',
    classes: 'bg-amber-50 text-amber-800 border-amber-300',
  },
  needs_information: {
    label: 'Needs Information',
    classes: 'bg-amber-100 text-amber-900 border-amber-400',
  },
  accepted: {
    label: 'Accepted',
    classes: 'bg-blue-50 text-blue-800 border-blue-300',
  },
  assigned: {
    label: 'Assigned',
    classes: 'bg-blue-100 text-blue-900 border-blue-300',
  },
  in_progress: {
    label: 'In Progress',
    classes: 'bg-indigo-50 text-indigo-800 border-indigo-300',
  },
  escalated: {
    label: 'Escalated',
    classes: 'bg-orange-100 text-orange-900 border-orange-300',
  },
  resolved: {
    label: 'Resolved',
    classes: 'bg-green-50 text-green-800 border-green-300',
  },
  reopened: {
    label: 'Reopened',
    classes: 'bg-amber-100 text-amber-900 border-amber-300',
  },
  rejected: {
    label: 'Rejected',
    classes: 'bg-red-50 text-red-800 border-red-300',
  },
  closed: {
    label: 'Closed',
    classes: 'bg-slate-200 text-slate-700 border-slate-300',
  },
};

export function StatusBadge({ status }) {
  const config = STATUS_STYLES[status] || {
    label: status || 'Unknown',
    classes: 'bg-slate-100 text-slate-700 border-slate-300',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${config.classes}`}
    >
      {config.label}
    </span>
  );
}
