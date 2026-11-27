import React from 'react';
import { useApp } from '../../context/AppContext';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react';

export default function Toast() {
  const { toasts, removeToast } = useApp();

  if (toasts.length === 0) return null;

  const icons = {
    success: <CheckCircle2 className="w-5 h-5 text-brand-success flex-shrink-0" />,
    warning: <AlertTriangle className="w-5 h-5 text-brand-warning flex-shrink-0" />,
    error: <AlertCircle className="w-5 h-5 text-brand-error flex-shrink-0" />,
    info: <Info className="w-5 h-5 text-teal flex-shrink-0" />,
  };

  const borders = {
    success: 'border-l-4 border-l-brand-success',
    warning: 'border-l-4 border-l-brand-warning',
    error: 'border-l-4 border-l-brand-error',
    info: 'border-l-4 border-l-teal',
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto bg-white rounded-lg shadow-dropdown border border-border p-3.5 flex items-center justify-between gap-3 transform transition-all duration-300 animate-in fade-in slide-in-from-bottom-2 ${
            borders[toast.type] || borders.info
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {icons[toast.type] || icons.info}
            <p className="text-xs font-medium text-content-primary leading-tight truncate">
              {toast.message}
            </p>
          </div>
          <button
            onClick={() => removeToast(toast.id)}
            className="text-content-secondary hover:text-content-primary p-1 rounded-md hover:bg-surface-subtle transition-colors"
            title="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
