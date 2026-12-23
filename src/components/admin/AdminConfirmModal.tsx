import React, { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface AdminConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  extraActionLabel?: string;
  onExtraAction?: () => void;
  onConfirm: () => void;
  onCancel: () => void;
}

export const AdminConfirmModal: React.FC<AdminConfirmModalProps> = ({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  extraActionLabel,
  onExtraAction,
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-confirm-title"
    >
      <div className="max-w-md w-full theme-card-surface rounded-2xl p-6 space-y-4 border border-slate-300 dark:border-slate-700 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                danger
                  ? 'bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-400'
                  : 'bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-400'
              }`}
            >
              <AlertTriangle className="w-5 h-5" />
            </span>
            <h3 id="admin-confirm-title" className="text-base font-bold text-slate-900 dark:text-white">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{message}</p>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
          {extraActionLabel && onExtraAction && (
            <button
              type="button"
              onClick={onExtraAction}
              className="theme-btn-cyan px-3.5 py-2 text-xs font-semibold rounded-lg cursor-pointer mr-auto"
            >
              {extraActionLabel}
            </button>
          )}
          <button
            type="button"
            onClick={onCancel}
            className="theme-btn-secondary px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
              danger
                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                : 'theme-btn-primary'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
