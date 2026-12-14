import { AlertCircle, CheckCircle2, Info, TriangleAlert } from 'lucide-react';

const VARIANT_MAP = {
  info: {
    classes: 'border-blue-200 bg-blue-50 text-blue-900',
    Icon: Info,
  },
  success: {
    classes: 'border-green-200 bg-green-50 text-green-900',
    Icon: CheckCircle2,
  },
  warning: {
    classes: 'border-amber-300 bg-amber-50 text-amber-950',
    Icon: TriangleAlert,
  },
  error: {
    classes: 'border-red-200 bg-red-50 text-red-900',
    Icon: AlertCircle,
  },
};

export function Alert({ variant = 'info', title, children, className = '' }) {
  const config = VARIANT_MAP[variant] || VARIANT_MAP.info;
  const { Icon } = config;

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-lg border p-3.5 text-sm ${config.classes} ${className}`.trim()}
    >
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={title ? 'mt-0.5' : ''}>{children}</div>}
      </div>
    </div>
  );
}
