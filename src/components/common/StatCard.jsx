import React from 'react';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';

export default function StatCard({
  icon: Icon,
  title,
  value,
  rate,
  change,
  trend = 'up',
  period = 'vs last month',
  subtitle,
}) {
  const isUp = trend === 'up';
  const isDown = trend === 'down';

  return (
    <div className="bg-white rounded-card border border-border p-5 shadow-card hover:shadow-card-hover transition-all duration-200">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-content-secondary">
          {title}
        </span>
        {Icon && (
          <div className="w-9 h-9 rounded-lg bg-teal-50 flex items-center justify-center text-teal">
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>

      <div className="mt-3 flex items-baseline gap-2">
        <h3 className="text-2xl lg:text-3xl font-semibold tracking-tight text-content-primary">
          {value}
        </h3>
        {rate && (
          <span className="text-xs font-semibold px-1.5 py-0.5 rounded bg-surface-subtle text-content-secondary border border-border">
            {rate}
          </span>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between text-xs pt-3 border-t border-border/60">
        {change ? (
          <div className="flex items-center gap-1">
            <span
              className={`inline-flex items-center font-medium ${
                isUp
                  ? 'text-brand-success'
                  : isDown
                  ? 'text-rose-600'
                  : 'text-content-secondary'
              }`}
            >
              {isUp && <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" />}
              {isDown && <ArrowDownRight className="w-3.5 h-3.5 mr-0.5" />}
              {change}
            </span>
            <span className="text-content-secondary">{period}</span>
          </div>
        ) : (
          <span className="text-content-secondary">{period}</span>
        )}

        {subtitle && (
          <span className="text-[11px] text-content-muted hidden sm:inline-block">
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}
