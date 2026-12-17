'use client';

import React from 'react';
import { LucideIcon } from 'lucide-react';

export interface PanelSectionProps {
  title: string;
  icon?: LucideIcon;
  action?: React.ReactNode;
  description?: string;
  children: React.ReactNode;
  className?: string;
}

export const PanelSection = React.memo(function PanelSection({
  title,
  icon: Icon,
  action,
  description,
  children,
  className = '',
}: PanelSectionProps) {
  return (
    <section
      className={`p-3 rounded-lg bg-sunken border border-hairline space-y-3 ${className}`}
    >
      <div className="flex items-center justify-between gap-2">
        <h4 className="font-semibold text-muted uppercase text-2xs tracking-wider flex items-center gap-1.5 min-w-0">
          {Icon && <Icon className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />}
          <span className="truncate">{title}</span>
        </h4>
        {action && <div className="shrink-0">{action}</div>}
      </div>

      {description && (
        <p className="text-2xs text-faint leading-relaxed">{description}</p>
      )}

      {children}
    </section>
  );
});
