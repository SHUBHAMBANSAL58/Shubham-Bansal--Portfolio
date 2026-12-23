import React from 'react';

export interface PremiumButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'cyan';
  size?: 'sm' | 'md' | 'lg';
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const SIZE_CLASSES: Record<NonNullable<PremiumButtonProps['size']>, string> = {
  sm: 'px-3 py-1.5 text-xs gap-1.5',
  md: 'px-4 py-2.5 text-xs sm:text-sm gap-2',
  lg: 'px-6 py-3 text-sm gap-2',
};

const VARIANT_CLASSES: Record<NonNullable<PremiumButtonProps['variant']>, string> = {
  primary: 'theme-btn-primary',
  secondary: 'theme-btn-secondary',
  ghost: 'theme-btn-ghost',
  cyan: 'theme-btn-cyan',
};

export const PremiumButton: React.FC<PremiumButtonProps> = ({
  variant = 'primary',
  size = 'md',
  leftIcon,
  rightIcon,
  className = '',
  children,
  type = 'button',
  ...rest
}) => {
  return (
    <button
      type={type}
      className={`${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
      {...rest}
    >
      {leftIcon}
      <span>{children}</span>
      {rightIcon}
    </button>
  );
};

export interface GlassPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  elevated?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const PANEL_PADDING: Record<NonNullable<GlassPanelProps['padding']>, string> = {
  none: '',
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-6 sm:p-8',
};

export const GlassPanel: React.FC<GlassPanelProps> = ({
  elevated = false,
  padding = 'md',
  className = '',
  children,
  ...rest
}) => {
  return (
    <div
      className={`theme-card-surface ${PANEL_PADDING[padding]} ${
        elevated ? 'shadow-lg dark:shadow-black/40' : ''
      } ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
};

export interface DimensionalCardProps extends React.HTMLAttributes<HTMLDivElement> {
  spotlight?: boolean;
  interactive?: boolean;
}

export const DimensionalCard: React.FC<DimensionalCardProps> = ({
  spotlight = true,
  interactive = true,
  className = '',
  children,
  onMouseMove,
  ...rest
}) => {
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (spotlight) {
      const target = e.currentTarget;
      const rect = target.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        target.style.setProperty('--spotlight-x', `${((e.clientX - rect.left) / rect.width) * 100}%`);
        target.style.setProperty('--spotlight-y', `${((e.clientY - rect.top) / rect.height) * 100}%`);
      }
    }
    onMouseMove?.(e);
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      className={`theme-card-surface ${spotlight ? 'nexus-spotlight-card' : ''} ${
        interactive ? 'transition-all duration-300 hover:-translate-y-0.5' : ''
      } ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
};

export interface AnimatedSectionHeaderProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  align?: 'left' | 'center';
}

export const AnimatedSectionHeader: React.FC<AnimatedSectionHeaderProps> = ({
  eyebrow,
  title,
  subtitle,
  action,
  align = 'left',
}) => {
  return (
    <div
      className={`flex flex-col ${
        align === 'center' ? 'items-center text-center' : 'md:flex-row md:items-end justify-between'
      } gap-6 mb-10`}
    >
      <div className={`${align === 'center' ? 'max-w-2xl' : 'max-w-xl'} space-y-2.5`}>
        <span className="text-xs font-mono uppercase tracking-widest theme-text-secondary-accent font-semibold block">
          {eyebrow}
        </span>
        <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
          {title}
        </h2>
        {subtitle && (
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
};

export interface TechnologyBadgeProps {
  label: string;
  active?: boolean;
  icon?: React.ReactNode;
  onClick?: () => void;
}

export const TechnologyBadge: React.FC<TechnologyBadgeProps> = ({
  label,
  active = false,
  icon,
  onClick,
}) => {
  const baseClass = `inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono font-medium rounded-lg border transition-colors ${
    active
      ? 'theme-accent-active shadow-xs'
      : 'bg-[var(--bg-card-elevated)] text-[var(--text-body)] border-[var(--border-subtle)]'
  }`;

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`${baseClass} hover:border-[var(--border-accent)] cursor-pointer`}
      >
        {icon}
        <span>{label}</span>
      </button>
    );
  }

  return (
    <span className={baseClass}>
      {icon}
      <span>{label}</span>
    </span>
  );
};

export interface StatCardProps {
  value: string;
  label: string;
  detail?: string;
}

export const StatCard: React.FC<StatCardProps> = ({ value, label, detail }) => {
  return (
    <div className="text-center sm:text-left p-2.5">
      <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white font-mono tabular-nums tracking-tight">
        {value}
      </div>
      <div className="text-xs text-slate-700 dark:text-slate-300 mt-1 font-semibold">
        {label}
      </div>
      {detail && (
        <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
          {detail}
        </div>
      )}
    </div>
  );
};

export const SkeletonCard: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div
      aria-hidden="true"
      className={`theme-card-surface rounded-2xl p-6 space-y-4 ${className}`}
    >
      <div className="h-4 w-1/3 rounded bg-slate-200 dark:bg-slate-800" />
      <div className="h-6 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
      <div className="space-y-2">
        <div className="h-3 w-full rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-3 w-5/6 rounded bg-slate-200 dark:bg-slate-800" />
      </div>
    </div>
  );
};
