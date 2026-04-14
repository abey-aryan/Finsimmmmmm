import React from 'react';
import { useTheme } from '../context/ThemeContext';

// Reusable Card Component
export const Card = ({ children, className = '', isDark = null }) => {
  const { isDark: themeIsDark } = useTheme();
  const dark = isDark !== null ? isDark : themeIsDark;

  return (
    <div
      className={`${
        dark
          ? 'bg-surface-container rounded-xl p-6 border border-white/5'
          : 'bg-surface-container rounded-xl p-6 border border-outline-variant/20'
      } ${className}`}
    >
      {children}
    </div>
  );
};

// Glass Panel Component
export const GlassPanel = ({ children, className = '', isDark = null }) => {
  const { isDark: themeIsDark } = useTheme();
  const dark = isDark !== null ? isDark : themeIsDark;

  return (
    <div
      className={`${
        dark
          ? 'glass-panel bg-surface-container/40 backdrop-blur-md border border-white/5'
          : 'bg-surface-container rounded-xl border border-outline-variant/20'
      } rounded-xl p-6 ${className}`}
    >
      {children}
    </div>
  );
};

// Button Component
export const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  isDark = null,
  ...props
}) => {
  const { isDark: themeIsDark } = useTheme();
  const dark = isDark !== null ? isDark : themeIsDark;

  const baseClasses = 'font-bold rounded-lg transition-all active:scale-95 flex items-center justify-center gap-2';

  const variantClasses = {
    primary: dark
      ? 'bg-primary text-on-primary hover:brightness-110'
      : 'bg-primary text-on-primary hover:brightness-110',
    secondary: dark
      ? 'bg-surface-container-high text-on-surface border border-outline/20 hover:bg-surface-container-highest'
      : 'bg-surface-container text-on-surface border border-outline-variant/30 hover:bg-surface-container-high',
    ghost: dark
      ? 'text-primary hover:bg-white/10'
      : 'text-primary hover:bg-primary/10',
  };

  const sizeClasses = {
    sm: 'px-4 py-2 text-sm',
    md: 'px-6 py-3 text-base',
    lg: 'px-8 py-4 text-lg',
  };

  return (
    <button
      className={`${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

// Badge Component
export const Badge = ({ children, variant = 'primary', className = '', isDark = null }) => {
  const { isDark: themeIsDark } = useTheme();
  const dark = isDark !== null ? isDark : themeIsDark;

  const variantClasses = {
    primary: dark
      ? 'bg-primary/20 text-primary border border-primary/30'
      : 'bg-primary/10 text-primary border border-primary/20',
    success: dark
      ? 'bg-green/20 text-green border border-green/30'
      : 'bg-green/10 text-green border border-green/20',
    error: dark
      ? 'bg-error/20 text-error border border-error/30'
      : 'bg-error/10 text-error border border-error/20',
    warning: dark
      ? 'bg-warning/20 text-warning border border-warning/30'
      : 'bg-warning/10 text-warning border border-warning/20',
  };

  return (
    <span
      className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest ${
        variantClasses[variant]
      } ${className}`}
    >
      {children}
    </span>
  );
};

// Input Component
export const Input = ({
  type = 'text',
  placeholder = '',
  className = '',
  isDark = null,
  ...props
}) => {
  const { isDark: themeIsDark } = useTheme();
  const dark = isDark !== null ? isDark : themeIsDark;

  return (
    <input
      type={type}
      placeholder={placeholder}
      className={`${
        dark
          ? 'bg-surface-container-low border border-outline/20 text-on-surface placeholder-on-surface-variant/50'
          : 'bg-surface-container border border-outline-variant/30 text-on-surface placeholder-on-surface-variant/50'
      } rounded-lg px-4 py-2 transition-all focus:ring-2 focus:ring-primary focus:border-primary ${className}`}
      {...props}
    />
  );
};

// Select Component
export const Select = ({
  options = [],
  value,
  onChange,
  className = '',
  isDark = null,
  ...props
}) => {
  const { isDark: themeIsDark } = useTheme();
  const dark = isDark !== null ? isDark : themeIsDark;

  return (
    <select
      value={value}
      onChange={onChange}
      className={`${
        dark
          ? 'bg-surface-container-low border border-outline/20 text-on-surface'
          : 'bg-surface-container border border-outline-variant/30 text-on-surface'
      } rounded-lg px-4 py-2 transition-all focus:ring-2 focus:ring-primary focus:border-primary ${className}`}
      {...props}
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
};

// Progress Bar Component
export const ProgressBar = ({
  value = 0,
  max = 100,
  variant = 'primary',
  className = '',
  isDark = null,
  label = null,
}) => {
  const { isDark: themeIsDark } = useTheme();
  const dark = isDark !== null ? isDark : themeIsDark;
  const percentage = (value / max) * 100;

  const variantClasses = {
    primary: 'bg-primary',
    success: 'bg-green',
    error: 'bg-error',
    warning: 'bg-warning',
  };

  return (
    <div className={className}>
      {label && (
        <div className="flex justify-between mb-2 text-sm font-semibold">
          <span>{label}</span>
          <span>{percentage.toFixed(0)}%</span>
        </div>
      )}
      <div
        className={`h-2 rounded-full overflow-hidden ${
          dark ? 'bg-surface-container-highest/30' : 'bg-surface-container-high'
        }`}
      >
        <div
          className={`h-full ${variantClasses[variant]} rounded-full transition-all duration-300`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};

// Icon Button Component
export const IconButton = ({
  icon,
  onClick,
  size = 'md',
  variant = 'default',
  className = '',
  isDark = null,
  ...props
}) => {
  const { isDark: themeIsDark } = useTheme();
  const dark = isDark !== null ? isDark : themeIsDark;

  const sizeClasses = {
    sm: 'p-1.5 text-sm',
    md: 'p-2 text-lg',
    lg: 'p-3 text-xl',
  };

  const variantClasses = {
    default: dark
      ? 'text-on-surface-variant hover:bg-white/10'
      : 'text-on-surface-variant hover:bg-primary/10',
    primary: dark
      ? 'text-primary hover:bg-primary/10'
      : 'text-primary hover:bg-primary/10',
    error: dark
      ? 'text-error hover:bg-error/10'
      : 'text-error hover:bg-error/10',
  };

  return (
    <button
      onClick={onClick}
      className={`rounded-full transition-all active:scale-95 ${sizeClasses[size]} ${
        variantClasses[variant]
      } ${className}`}
      {...props}
    >
      <span className="material-symbols-outlined">{icon}</span>
    </button>
  );
};

// Section Header Component
export const SectionHeader = ({ title, subtitle = '', icon = null, className = '', isDark = null }) => {
  const { isDark: themeIsDark } = useTheme();
  const dark = isDark !== null ? isDark : themeIsDark;

  return (
    <div className={`space-y-2 mb-6 ${className}`}>
      <h2 className={`text-2xl font-bold ${isDark ? 'text-on-surface' : 'text-on-surface'} flex items-center gap-3`}>
        {icon && <span className="material-symbols-outlined text-primary">{icon}</span>}
        {title}
      </h2>
      {subtitle && <p className={`text-on-surface-variant text-sm`}>{subtitle}</p>}
    </div>
  );
};

// Stat Card Component
export const StatCard = ({
  label,
  value,
  change = null,
  icon = null,
  variant = 'default',
  className = '',
  isDark = null,
}) => {
  const { isDark: themeIsDark } = useTheme();
  const dark = isDark !== null ? isDark : themeIsDark;

  const isPositive = change && change >= 0;

  return (
    <Card className={className} isDark={dark}>
      {label && (
        <div className="text-xs font-bold text-on-surface-variant uppercase tracking-widest mb-2">
          {label}
        </div>
      )}
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="text-2xl font-bold text-on-surface">{value}</div>
          {change !== null && (
            <div
              className={`text-xs font-bold mt-1 ${
                isPositive ? 'text-green' : 'text-error'
              }`}
            >
              {isPositive ? '↑' : '↓'} {Math.abs(change)}%
            </div>
          )}
        </div>
        {icon && (
          <div
            className={`p-3 rounded-lg ${
              dark ? 'bg-primary/10' : 'bg-primary/10'
            }`}
          >
            <span className="material-symbols-outlined text-primary text-xl">{icon}</span>
          </div>
        )}
      </div>
    </Card>
  );
};
