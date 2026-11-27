import React from 'react';
import { Database, Plus } from 'lucide-react';

export default function EmptyState({
  icon: Icon = Database,
  title = 'No records found',
  description = 'Try adjusting your search filters or importing a new CSV file to view data.',
  actionLabel,
  onAction,
}) {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center bg-white rounded-card border border-border">
      <div className="w-12 h-12 rounded-full bg-surface-subtle flex items-center justify-center text-content-muted mb-4 border border-border">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="text-base font-semibold text-content-primary mb-1">
        {title}
      </h3>
      <p className="text-xs text-content-secondary max-w-sm mb-6 leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal hover:bg-teal-hover rounded-lg shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          {actionLabel}
        </button>
      )}
    </div>
  );
}
