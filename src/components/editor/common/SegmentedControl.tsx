'use client';

import React from 'react';
import { LucideIcon } from 'lucide-react';

export interface SegmentedOption<T extends string | number> {
  value: T;
  label: string;
  icon?: LucideIcon;
}

export interface SegmentedControlProps<T extends string | number> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (val: T) => void;
  cols?: number;
  size?: 'sm' | 'md';
  iconsOnly?: boolean;
  className?: string;
  /** Accessible name for the group, e.g. "Paper orientation". */
  label?: string;
}

export function SegmentedControl<T extends string | number>({
  options,
  value,
  onChange,
  cols,
  size = 'md',
  iconsOnly = false,
  className = '',
  label,
}: SegmentedControlProps<T>) {
  const colCount = cols || (options.length === 2 ? 2 : options.length === 4 ? 4 : 3);
  const colClassMap: Record<number, string> = {
    1: 'grid-cols-1',
    2: 'grid-cols-2',
    3: 'grid-cols-3',
    4: 'grid-cols-4',
    5: 'grid-cols-5',
    6: 'grid-cols-6',
  };
  const gridColClass = colClassMap[colCount] || 'grid-cols-3';

  const padClass = size === 'sm' ? 'py-1.5 px-2 text-2xs' : 'py-2 px-2.5 text-xs';

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`grid ${gridColClass} gap-1 p-1 rounded-md bg-canvas border border-hairline ${className}`}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        const Icon = opt.icon;
        const showIconOnly = iconsOnly && !!Icon;
        return (
          <button
            key={String(opt.value)}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(opt.value)}
            title={opt.label}
            aria-label={showIconOnly ? opt.label : undefined}
            className={`${padClass} rounded-sm font-medium flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer ${ active
                ? 'bg-accent text-oncolor font-semibold'
                : 'text-muted hover:bg-raised hover:text-strong'
            }`}
          >
            {Icon && <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
            {!showIconOnly && <span className="truncate">{opt.label}</span>}
          </button>
        );
      })}
    </div>
  );
}
