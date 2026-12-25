'use client';

import React from 'react';
import { AspectRatioPreset, TransformConfig } from '@/types/editor';
import { BentoCard } from './BentoCard';
import {
  Crop as CropIcon,
  RotateCw,
  RotateCcw,
  FlipHorizontal,
  FlipVertical,
  Image as ImageIcon,
  Square,
  RectangleHorizontal,
  RectangleVertical,
  Tv,
  Ratio,
} from 'lucide-react';

interface CropTransformBentoCardProps {
  transform: TransformConfig;
  /** Dimensions of the current (possibly already cropped) output. */
  imageWidth: number;
  imageHeight: number;
  /**
   * Dimensions of the rotated-but-uncropped source. Crop rectangles are
   * normalised against this, so aspect presets must be computed from it —
   * using the already-cropped output compounded the crop on every pick.
   */
  baseWidth?: number;
  baseHeight?: number;
  onChange: (updates: Partial<TransformConfig>) => void;
  colSpan?: string;
}

const ASPECT_RATIOS: { id: AspectRatioPreset; label: string; icon: React.ElementType; ratio?: number }[] = [
  { id: 'original', label: 'Original', icon: ImageIcon },
  { id: '1:1', label: '1:1 Square', icon: Square, ratio: 1 },
  { id: '4:3', label: '4:3 Classic', icon: RectangleHorizontal, ratio: 4 / 3 },
  { id: '3:4', label: '3:4 Portrait', icon: RectangleVertical, ratio: 3 / 4 },
  { id: '16:9', label: '16:9 Cinema', icon: Tv, ratio: 16 / 9 },
  { id: '3:2', label: '3:2 Canvas', icon: Ratio, ratio: 3 / 2 },
];

export function CropTransformBentoCard({
  transform,
  imageWidth,
  imageHeight,
  baseWidth,
  baseHeight,
  onChange,
  colSpan = '',
}: CropTransformBentoCardProps) {
  const srcW = baseWidth && baseWidth > 0 ? baseWidth : imageWidth;
  const srcH = baseHeight && baseHeight > 0 ? baseHeight : imageHeight;
  // A 90° turn swaps the axes the crop was normalised against, so an aspect
  // preset would come out transposed. Clear it and let the user re-pick.
  const rotateBy = (deg: 90 | 270) => {
    const next = ((transform.rotation + deg) % 360) as 0 | 90 | 180 | 270;
    const hasPreset = transform.aspectRatio !== 'original' && transform.crop;
    onChange(hasPreset ? { rotation: next, aspectRatio: 'original', crop: null } : { rotation: next });
  };
  const handleRotateCW = () => rotateBy(90);
  const handleRotateCCW = () => rotateBy(270);

  const handleSelectAspectRatio = (preset: AspectRatioPreset) => {
    if (preset === 'original') {
      onChange({ aspectRatio: 'original', crop: null });
      return;
    }

    const item = ASPECT_RATIOS.find((a) => a.id === preset);
    if (!item || !item.ratio) return;

    const targetRatio = item.ratio;
    const currentRatio = srcW / Math.max(1, srcH);

    let cropW = 1.0;
    let cropH = 1.0;
    let cropX = 0;
    let cropY = 0;

    if (currentRatio > targetRatio) {
      cropW = targetRatio / currentRatio;
      cropX = (1 - cropW) / 2;
    } else {
      cropH = currentRatio / targetRatio;
      cropY = (1 - cropH) / 2;
    }

    onChange({
      aspectRatio: preset,
      crop: {
        x: cropX,
        y: cropY,
        width: cropW,
        height: cropH,
      },
    });
  };

  return (
    <BentoCard
      title="Crop & Transform"
      icon={CropIcon}
      badge={transform.aspectRatio}
      colSpan={colSpan}
    >
      {/* 4 Geometric Operations (Icons Only) */}
      <div>
        <div className="flex items-center gap-1.5 mb-1.5 text-muted">
          <RotateCw className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
          <span className="text-2xs font-semibold uppercase tracking-wider">Orientation</span>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
        <button
          type="button"
          onClick={handleRotateCW}
          className="p-3 rounded-xl bg-sunken hover:bg-accent/15 border border-hairline hover:border-accent/40 flex items-center justify-center transition-all text-accent"
          title="Rotate 90° Clockwise"
          aria-label="Rotate 90° Clockwise"
        >
          <RotateCw className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={handleRotateCCW}
          className="p-3 rounded-xl bg-sunken hover:bg-accent/15 border border-hairline hover:border-accent/40 flex items-center justify-center transition-all text-accent"
          title="Rotate 90° Counter-Clockwise"
          aria-label="Rotate 90° Counter-Clockwise"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => onChange({ flipH: !transform.flipH })}
          aria-pressed={transform.flipH}
          className={`p-3 rounded-xl border flex items-center justify-center transition-all ${ transform.flipH
              ? 'bg-accent text-oncolor font-bold border-accent'
              : 'bg-sunken hover:bg-accent/15 border-hairline text-muted hover:text-strong'
          }`}
          title="Flip Horizontal"
          aria-label="Flip Horizontal"
        >
          <FlipHorizontal className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => onChange({ flipV: !transform.flipV })}
          aria-pressed={transform.flipV}
          className={`p-3 rounded-xl border flex items-center justify-center transition-all ${ transform.flipV
              ? 'bg-accent text-oncolor font-bold border-accent'
              : 'bg-sunken hover:bg-accent/15 border-hairline text-muted hover:text-strong'
          }`}
          title="Flip Vertical"
          aria-label="Flip Vertical"
        >
          <FlipVertical className="w-4 h-4" />
        </button>
        </div>
      </div>

      {/* Aspect Ratio Selector (Icons Only) */}
      <div>
        <div className="flex items-center gap-1.5 mb-1.5 text-muted">
          <Square className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
          <span className="text-2xs font-semibold uppercase tracking-wider">Aspect Ratio</span>
        </div>
        <div className="grid grid-cols-6 gap-1.5">
          {ASPECT_RATIOS.map((item) => {
            const active = transform.aspectRatio === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectAspectRatio(item.id)}
                title={item.label}
                aria-label={item.label}
                aria-pressed={active}
                className={`py-2 px-1 rounded-xl border flex items-center justify-center transition-all ${ active
                    ? 'bg-accent text-oncolor font-semibold border-accent'
                    : 'bg-sunken hover:bg-accent/10 border-hairline text-muted hover:text-strong'
                }`}
              >
                <Icon className="w-4 h-4" />
              </button>
            );
          })}
        </div>
      </div>
    </BentoCard>
  );
}
