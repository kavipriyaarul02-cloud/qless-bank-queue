import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export interface ToastMessage {
  kind: 'success' | 'error' | 'info';
  text: string;
}

export const InlineAlert: React.FC<{
  kind: 'success' | 'error' | 'info' | 'warning';
  text: string;
  onDismiss?: () => void;
}> = ({ kind, text, onDismiss }) => {
  const styles = {
    success: 'bg-success-container text-success-onContainer border-success/30',
    error: 'bg-danger-container text-danger-onContainer border-danger/30',
    warning: 'bg-warning-container text-warning-onContainer border-warning/30',
    info: 'bg-primary-container text-primary-onContainer border-primary/25',
  };

  const icons = {
    success: <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />,
    error: <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />,
    warning: <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />,
    info: <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />,
  };

  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm font-medium animate-surface-enter ${styles[kind]}`}
    >
      {icons[kind]}
      <span className="flex-1 leading-snug">{text}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="rounded p-0.5 hover:opacity-75 shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
