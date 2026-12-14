const PRIORITY_STYLES = {
  low: { label: 'Low', classes: 'bg-slate-100 text-slate-700' },
  medium: { label: 'Medium', classes: 'bg-blue-50 text-blue-700' },
  high: { label: 'High', classes: 'bg-amber-100 text-amber-800' },
  critical: { label: 'Critical', classes: 'bg-red-100 text-red-800' },
};

export function PriorityBadge({ priority }) {
  const config = PRIORITY_STYLES[priority] || PRIORITY_STYLES.medium;
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${config.classes}`}
    >
      {config.label}
    </span>
  );
}
