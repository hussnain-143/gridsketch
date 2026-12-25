'use client';

import React from 'react';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastProps {
  message: string;
  type?: ToastType;
}

const VARIANTS: Record<
  ToastType,
  { icon: typeof Info; surface: string; iconColor: string }
> = {
  success: {
    icon: CheckCircle2,
    surface: 'border-success/40 text-success',
    iconColor: 'text-success',
  },
  error: {
    icon: AlertCircle,
    surface: 'border-danger/40 text-danger',
    iconColor: 'text-danger',
  },
  info: {
    icon: Info,
    surface: 'border-line text-strong',
    iconColor: 'text-accent',
  },
};

/**
 * Transient status HUD, anchored under the studio header.
 *
 * `pointer-events-none` is deliberate: the toast is purely informational and
 * must never intercept a click aimed at the canvas beneath it.
 */
export function Toast({ message, type = 'info' }: ToastProps) {
  const { icon: Icon, surface, iconColor } = VARIANTS[type];

  return (
    <div
      role="status"
      aria-live="polite"
      className={`no-print fixed top-[calc(4rem+env(safe-area-inset-top,0px))] left-1/2 -translate-x-1/2 z-50 max-w-[92vw] flex items-center gap-2 pl-3 pr-3.5 py-2 rounded-lg text-xs font-medium bg-surface/95 backdrop-blur-xl border shadow-e3 animate-toast-in pointer-events-none ${surface}`}
    >
      <Icon className={`w-3.5 h-3.5 shrink-0 ${iconColor}`} aria-hidden="true" />
      <span className="truncate">{message}</span>
    </div>
  );
}
