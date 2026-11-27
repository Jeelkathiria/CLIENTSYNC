import React from 'react';

export default function PageHeader({
  title,
  subtitle,
  actions,
  badge,
}) {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-border mb-6">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-2xl font-semibold text-content-primary tracking-tight">
            {title}
          </h1>
          {badge && <div>{badge}</div>}
        </div>
        {subtitle && (
          <p className="mt-1 text-sm text-content-secondary">
            {subtitle}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex items-center gap-3 flex-wrap">
          {actions}
        </div>
      )}
    </div>
  );
}
