import React from 'react';

export interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  optionalInputLabel?: string;
  optionalInputPlaceholder?: string;
  inputValue?: string;
  onInputChange?: (value: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  optionalInputLabel,
  optionalInputPlaceholder,
  inputValue = '',
  onInputChange,
  onConfirm,
  onCancel,
}: Readonly<ConfirmDialogProps>) {
  if (!isOpen) return null;

  return (
    <div
      className="kiosk-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      style={{ zIndex: 100000 }}
    >
      <div className="kiosk-modal" style={{ maxWidth: '440px' }}>
        <h2 id="confirm-dialog-title" style={{ marginTop: 0 }}>
          {title}
        </h2>
        <p style={{ color: 'var(--wb-text-secondary, #cbd5e1)', lineHeight: 1.5 }}>{message}</p>

        {optionalInputLabel && onInputChange && (
          <label style={{ display: 'block', marginTop: '12px', textAlign: 'left' }}>
            {optionalInputLabel}
            <input
              type="text"
              value={inputValue}
              onChange={(e) => onInputChange(e.target.value)}
              placeholder={optionalInputPlaceholder}
              style={{ marginTop: '6px', width: '100%' }}
            />
          </label>
        )}

        <div className="kiosk-modal-actions" style={{ marginTop: '20px' }}>
          <button type="button" className="secondary-button" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            style={
              danger
                ? {
                    background: 'var(--wb-danger, #dc2626)',
                    color: 'var(--wb-accent-contrast, #ffffff)',
                    borderColor: 'var(--wb-danger, #dc2626)',
                  }
                : undefined
            }
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
