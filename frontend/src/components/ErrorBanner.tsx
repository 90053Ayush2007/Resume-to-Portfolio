import { AlertCircle, RotateCcw, X } from 'lucide-react';

interface ErrorBannerProps {
  message: string;
  onDismiss: () => void;
}

export function ErrorBanner({ message, onDismiss }: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className="fade-enter flex flex-wrap items-start justify-between gap-3 rounded-xl border p-4"
      style={{
        backgroundColor: 'var(--danger-bg)',
        borderColor: 'var(--danger-border)',
        color: 'var(--danger-ink)',
      }}
    >
      <div className="flex items-start gap-3">
        <AlertCircle size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
        <div>
          <p className="m-0 text-sm font-bold">Could not generate portfolio from this file</p>
          <p className="m-0 mt-1 text-sm">{message}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss error message"
        className="touch-btn inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer"
        style={{
          backgroundColor: 'var(--surface)',
          borderColor: 'var(--danger-border)',
          color: 'var(--danger-ink)',
        }}
      >
        <RotateCcw size={14} aria-hidden="true" />
        <span>Try Again</span>
        <X size={14} aria-hidden="true" className="sr-only" />
      </button>
    </div>
  );
}
