import { Link } from 'react-router-dom';

const VARIANT_CLASSES = {
  primary:
    'bg-blue-700 text-white hover:bg-blue-800 focus-visible:ring-blue-600 shadow-xs',
  secondary:
    'bg-slate-900 text-white hover:bg-slate-800 focus-visible:ring-slate-700',
  outline:
    'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 focus-visible:ring-blue-600',
  success:
    'bg-green-600 text-white hover:bg-green-700 focus-visible:ring-green-600',
  danger:
    'bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-600',
  ghost:
    'text-slate-700 hover:bg-slate-100 focus-visible:ring-blue-600',
};

const SIZE_CLASSES = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2 text-sm',
  lg: 'px-5 py-2.5 text-base',
};

export function Button({
  variant = 'primary',
  size = 'md',
  to,
  type = 'button',
  className = '',
  disabled = false,
  children,
  ...props
}) {
  const baseClasses =
    'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60';
  const classes = `${baseClasses} ${VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary} ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`.trim();

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <button type={type} disabled={disabled} className={classes} {...props}>
      {children}
    </button>
  );
}
