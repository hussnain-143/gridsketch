'use client';

import React, { useId } from 'react';
import { LucideIcon } from 'lucide-react';

export interface RangeSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  icon?: LucideIcon;
  formatValue?: (val: number) => string;
  onChange: (val: number) => void;
  onCommit?: () => void;
  disabled?: boolean;
  leftLabel?: string;
  centerLabel?: string;
  rightLabel?: string;
  className?: string;
  iconOnly?: boolean;
}

export const RangeSlider = React.memo(function RangeSlider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  icon: Icon,
  formatValue,
  onChange,
  onCommit,
  disabled = false,
  leftLabel,
  centerLabel,
  rightLabel,
  className = '',
  iconOnly = false,
}: RangeSliderProps) {
  const id = useId();
  const displayVal = formatValue
    ? formatValue(value)
    : `${value}${unit ? ` ${unit}` : ''}`;

  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <label
          htmlFor={id}
          className={`flex items-center gap-1.5 font-medium min-w-0 ${ disabled ? 'text-faint' : 'text-muted'
          }`}
          title={label}
        >
          {Icon && <Icon className="w-3.5 h-3.5 shrink-0 stroke-2" aria-hidden="true" />}
          <span className={iconOnly ? 'sr-only' : 'truncate'}>{label}</span>
        </label>
        <span
          className={`font-mono tabular-nums text-xs font-semibold shrink-0 ${ disabled ? 'text-faint' : 'text-strong'
          }`}
        >
          {displayVal}
        </span>
      </div>

      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-label={label}
        aria-valuetext={displayVal}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        onMouseUp={onCommit}
        onTouchEnd={onCommit}
        onKeyUp={onCommit}
        className="w-full cursor-pointer disabled:cursor-not-allowed"
      />

      {(leftLabel || centerLabel || rightLabel) && (
        <div className="flex justify-between text-2xs text-faint font-mono select-none px-0.5">
          <span>{leftLabel || ''}</span>
          <span>{centerLabel || ''}</span>
          <span>{rightLabel || ''}</span>
        </div>
      )}
    </div>
  );
});
