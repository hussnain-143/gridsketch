'use client';

import React, { useCallback, useEffect, useId, useRef } from 'react';
import { X, LucideIcon } from 'lucide-react';

export interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  /** Max width of the panel. Defaults to the 2xl modal size. */
  size?: 'sm' | 'md' | 'lg';
  /** Footer action row, rendered on a sunken bar under the body. */
  footer?: React.ReactNode;
  /** Extra controls rendered in the header, left of the close button. */
  headerAction?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  /**
   * Keep the dialog in the print flow. By default dialogs carry `no-print`;
   * the print preview must not, or `window.print()` produces a blank sheet.
   */
  printable?: boolean;
}

const SIZES: Record<NonNullable<DialogProps['size']>, string> = {
  sm: 'max-w-md',
  md: 'max-w-xl',
  lg: 'max-w-2xl',
};

/**
 * Shared modal shell: backdrop, panel, header and footer.
 *
 * Replaces the three hand-rolled shells in ExportModal, PrintModal and
 * PermissionDialog, which each had different blur, radius and padding — and
 * none of which handled Escape, focus or background scroll.
 */
export function Dialog({
  isOpen,
  onClose,
  title,
  subtitle,
  icon: Icon,
  size = 'lg',
  footer,
  headerAction,
  children,
  className = '',
  bodyClassName = '',
  printable = false,
}: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descId = useId();

  // Close on Escape, from anywhere in the document.
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  // Move focus into the panel so keyboard and screen-reader users land
  // inside the dialog rather than behind it.
  useEffect(() => {
    if (!isOpen) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    return () => previouslyFocused?.focus?.();
  }, [isOpen]);

  // Keep Tab inside the dialog while it is open.
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key !== 'Tab') return;
    const panel = panelRef.current;
    if (!panel) return;
    const focusable = panel.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }, []);

  if (!isOpen) return null;

  return (
    <div
      className={`${printable ? '' : 'no-print'} fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-md select-none animate-backdrop-fade`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={subtitle ? descId : undefined}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className={`relative w-full ${SIZES[size]} max-h-[94vh] flex flex-col rounded-2xl overflow-hidden bg-surface border border-line shadow-e4 text-strong outline-none animate-dialog-in ${className}`}
      >
        {/* Header */}
        <header className="flex items-center justify-between gap-3 p-4 border-b border-hairline bg-sunken shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {Icon && (
              <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-surface border border-line text-accent shrink-0">
                <Icon className="w-4 h-4" aria-hidden="true" />
              </div>
            )}
            <div className="min-w-0">
              <h2 id={titleId} className="font-semibold text-sm text-strong truncate">
                {title}
              </h2>
              {subtitle && (
                <p id={descId} className="text-xs text-muted truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {headerAction}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="p-1.5 rounded-md text-muted hover:text-strong hover:bg-raised transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Body */}
        <div className={`flex-1 min-h-0 overflow-y-auto ${bodyClassName}`}>{children}</div>

        {/* Footer */}
        {footer && (
          <footer className="p-4 bg-sunken border-t border-hairline flex items-center justify-end gap-2 shrink-0">
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
}
