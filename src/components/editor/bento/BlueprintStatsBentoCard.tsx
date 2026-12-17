'use client';

import React from 'react';
import { BentoCard } from './BentoCard';
import { GridConfig, PaperConfig, FilterMode } from '@/types/editor';
import { calculatePaperGridScale } from '@/lib/image/paper-calculator';
import {
  Sparkles,
  Printer,
  Download,
  SplitSquareVertical,
  Ruler,
  FileText,
  Grid3X3,
  Scaling,
  SunMoon,
} from 'lucide-react';

interface BlueprintStatsBentoCardProps {
  grid: GridConfig;
  paper: PaperConfig;
  mode: FilterMode;
  imageWidth: number;
  imageHeight: number;
  onOpenPrint: () => void;
  onOpenExport: () => void;
  showCompare: boolean;
  onToggleCompare: () => void;
  colSpan?: string;
}

export function BlueprintStatsBentoCard({
  grid,
  paper,
  mode,
  imageWidth,
  imageHeight,
  onOpenPrint,
  onOpenExport,
  showCompare,
  onToggleCompare,
  colSpan = '',
}: BlueprintStatsBentoCardProps) {
  const scale = calculatePaperGridScale(
    imageWidth,
    imageHeight,
    grid.rows,
    grid.columns,
    paper,
    0,
    grid
  );

  const totalCells = grid.rows * grid.columns;

  return (
    <BentoCard
      title="Blueprint Specs"
      icon={Sparkles}
      badge={`${totalCells} Cells`}
      colSpan={colSpan}
    >
      {/* Metrics Row in Layered Glass (Icons Only) */}
      <div className="grid grid-cols-2 gap-2">
        <div className="p-3 rounded-xl bg-sunken backdrop-blur-md border border-hairline">
          <div className="flex items-center gap-1.5 text-accent mb-1" title="Cell Paper Size">
            <Ruler className="w-3.5 h-3.5" />
          </div>
          <div className="text-sm font-bold font-mono text-accent">
            {scale.cellWidthMm.toFixed(1)} × {scale.cellHeightMm.toFixed(1)}{' '}
            <span className="text-2xs text-muted font-normal">mm</span>
          </div>
          <span className="text-2xs font-mono text-accent">
            {scale.isExactGrid && scale.remainderColMm !== undefined && scale.remainderRowMm !== undefined && (Math.abs(scale.remainderColMm - scale.cellWidthMm) > 0.1 || Math.abs(scale.remainderRowMm - scale.cellHeightMm) > 0.1)
              ? `Edge: ${scale.remainderColMm.toFixed(1)}×${scale.remainderRowMm.toFixed(1)} mm`
              : `${scale.cellWidthIn.toFixed(2)}″ × ${scale.cellHeightIn.toFixed(2)}″`}
          </span>
        </div>

        <div className="p-3 rounded-xl bg-sunken backdrop-blur-md border border-hairline">
          <div className="flex items-center gap-1.5 text-accent mb-1" title="Paper Sheet Format">
            <FileText className="w-3.5 h-3.5" />
          </div>
          <div className="text-sm font-bold font-mono text-strong">
            {paper.preset} {paper.orientation === 'portrait' ? 'Port.' : 'Land.'}
          </div>
          <span className="text-2xs font-mono text-muted">
            {scale.paperWidthMm} × {scale.paperHeightMm} mm
          </span>
        </div>
      </div>

      {/* Configuration Status Chips (Icons Only) */}
      <div className="p-3 rounded-xl bg-sunken backdrop-blur-md border border-hairline space-y-1.5 text-2xs">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-accent" title="Grid Matrix Cells">
            <Grid3X3 className="w-3.5 h-3.5" />
          </span>
          <span className="font-mono text-strong font-medium">
            {grid.columns} × {grid.rows} ({totalCells})
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-accent" title="Fit Mode">
            <Scaling className="w-3.5 h-3.5" />
          </span>
          <span className="font-mono text-accent uppercase font-semibold">
            {paper.fitMode || 'cover'}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-accent" title="Tonal Mode">
            <SunMoon className="w-3.5 h-3.5" />
          </span>
          <span className="font-mono text-accent capitalize font-medium">
            {mode.replace('_', ' ')}
          </span>
        </div>
      </div>

      {/* Action Buttons (Icons Only) */}
      <div className="grid grid-cols-3 gap-2 pt-1">
        <button
          type="button"
          onClick={onOpenPrint}
          title="Print Reference Sheet"
          className="p-3 rounded-xl bg-surface hover:bg-accent/15 border border-accent/40 hover:border-accent/50 text-accent flex items-center justify-center transition-all"
        >
          <Printer className="w-5 h-5 stroke-[2]" />
        </button>

        <button
          type="button"
          onClick={onToggleCompare}
          title={showCompare ? 'Exit Compare View' : 'Compare Original Photo'}
          className={`p-3 rounded-xl border flex items-center justify-center transition-all ${ showCompare
              ? 'bg-accent/20 border-accent/50 text-accent'
              : 'bg-sunken hover:bg-accent/15 border-hairline text-accent'
          }`}
        >
          <SplitSquareVertical className="w-5 h-5 stroke-[2]" />
        </button>

        <button
          type="button"
          onClick={onOpenExport}
          title="Export Artwork Image"
          className="p-3 rounded-xl bg-accent hover:bg-accent-hi text-oncolor font-bold flex items-center justify-center transition-all"
        >
          <Download className="w-5 h-5 stroke-[2.4]" />
        </button>
      </div>
    </BentoCard>
  );
}
