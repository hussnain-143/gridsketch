'use client';

import React from 'react';
import Link from 'next/link';

type LogoSize = 'sm' | 'md' | 'lg' | 'xl' | 'hero';

interface BrandLogoProps {
  size?: LogoSize;
  showTagline?: boolean;
  clickable?: boolean;
  className?: string;
  badgeText?: string;
}

const PIXEL_SIZES: Record<LogoSize, number> = {
  sm: 32,
  md: 40,
  lg: 48,
  xl: 60,
  hero: 76,
};

/**
 * GridSketch mark — a 2×2 drafting grid with the active cell filled.
 *
 * Deliberately built from five strokes and one fill. The previous mark
 * carried a 5×5 grid, corner crop marks and a dashed reticle that all
 * disappeared below roughly 48px, leaving a bare letterform at the two
 * sizes the logo actually ships at (32px header, 16px favicon). Everything
 * here survives a 16px render.
 *
 * Crop marks are the one piece of detail that is size-gated: they only
 * appear from `lg` upward, where there are enough pixels to resolve them.
 */
export function BrandLogoMark({
  size = 'md',
  className = '',
}: {
  size?: LogoSize;
  /** @deprecated glow is no longer part of the mark */
  glow?: boolean;
  className?: string;
}) {
  const dim = PIXEL_SIZES[size];
  const showCropMarks = size === 'lg' || size === 'xl' || size === 'hero';

  return (
    <svg
      width={dim}
      height={dim}
      viewBox="0 0 512 512"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="GridSketch"
      className={`shrink-0 ${className}`}
    >
      {/* Tile */}
      <rect width="512" height="512" rx="114" fill="var(--color-surface)" />
      <rect
        x="1.25"
        y="1.25"
        width="509.5"
        height="509.5"
        rx="113"
        fill="none"
        stroke="var(--color-line-strong)"
        strokeWidth="2.5"
      />

      {/* Active cell — the "sketch" moment, top-right quadrant */}
      <rect x="256" y="96" width="160" height="160" fill="var(--color-accent)" />

      {/* Crop marks (large sizes only) */}
      {showCropMarks && (
        <g
          stroke="var(--color-accent)"
          strokeWidth="14"
          opacity="0.5"
          strokeLinecap="round"
          fill="none"
        >
          <path d="M 48 76 V 48 H 76" />
          <path d="M 436 48 H 464 V 76" />
          <path d="M 464 436 V 464 H 436" />
          <path d="M 76 464 H 48 V 436" />
        </g>
      )}

      {/* 2×2 grid */}
      <g stroke="var(--color-strong)" strokeWidth="40" strokeLinecap="square" fill="none">
        <rect x="96" y="96" width="320" height="320" />
        <line x1="256" y1="96" x2="256" y2="416" />
        <line x1="96" y1="256" x2="416" y2="256" />
      </g>
    </svg>
  );
}

export function BrandLogo({
  size = 'md',
  showTagline = false,
  clickable = true,
  className = '',
  badgeText,
}: BrandLogoProps) {
  const fontSizes: Record<LogoSize, string> = {
    sm: 'text-base',
    md: 'text-md',
    lg: 'text-lg',
    xl: 'text-xl',
    hero: 'text-2xl sm:text-3xl lg:text-4xl',
  };

  const content = (
    <div className={`flex items-center gap-2 select-none ${className}`}>
      <BrandLogoMark size={size} />

      <div className="flex flex-col leading-tight">
        <div className="flex items-center tracking-tight font-sans">
          <span className={`font-semibold text-strong ${fontSizes[size]}`}>Grid</span>
          <span className={`font-semibold text-accent ${fontSizes[size]}`}>Sketch</span>

          {badgeText && (
            <span className="ml-2 px-1.5 py-0.5 rounded-xs text-2xs font-mono uppercase tracking-wider bg-accent/10 text-accent border border-accent/20 hidden sm:inline-block">
              {badgeText}
            </span>
          )}
        </div>

        {showTagline && (
          <span className="text-2xs font-medium tracking-wider text-muted uppercase">
            Precision Drafting Studio
          </span>
        )}
      </div>
    </div>
  );

  if (clickable) {
    return (
      <Link href="/" className="inline-block rounded-md hover:opacity-90 transition-opacity">
        {content}
      </Link>
    );
  }

  return content;
}
