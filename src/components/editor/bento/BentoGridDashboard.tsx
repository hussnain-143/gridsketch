'use client';

import React from 'react';
import {
  GridConfig,
  PaperConfig,
  FilterMode,
  TransformConfig,
  AdjustmentConfig,
} from '@/types/editor';
import { CanvasHeroBentoCard } from './CanvasHeroBentoCard';
import { ImageFitBentoCard } from './ImageFitBentoCard';
import { GridBlueprintBentoCard } from './GridBlueprintBentoCard';
import { PaperRulerBentoCard } from './PaperRulerBentoCard';
import { ModesBentoCard } from './ModesBentoCard';
import { CropTransformBentoCard } from './CropTransformBentoCard';
import { BlueprintStatsBentoCard } from './BlueprintStatsBentoCard';

interface BentoGridDashboardProps {
  processedCanvas: HTMLCanvasElement | null;
  rawImageCanvas: HTMLCanvasElement | null;
  sourceWidth?: number;
  sourceHeight?: number;
  grid: GridConfig;
  onGridChange: (updates: Partial<GridConfig>) => void;
  paper: PaperConfig;
  onPaperChange: (updates: Partial<PaperConfig>) => void;
  mode: FilterMode;
  onModeChange: (newMode: FilterMode) => void;
  adjustments?: AdjustmentConfig;
  onAdjustmentsChange?: (updates: Partial<AdjustmentConfig>) => void;
  transform: TransformConfig;
  onTransformChange: (updates: Partial<TransformConfig>) => void;
  imageName: string;
  imageWidth: number;
  imageHeight: number;
  /** Rotated, uncropped source size — feeds the crop card's aspect presets. */
  baseWidth?: number;
  baseHeight?: number;
  showCompare: boolean;
  onToggleCompare: () => void;
  isProcessing: boolean;
  showPage: boolean;
  onToggleShowPage: () => void;
  isMovingImage: boolean;
  onToggleMoveImage: () => void;
  onOpenPrint: () => void;
  onOpenExport: () => void;
  onExpandFocus: () => void;
  onUploadImage?: (file: File) => void;
  onTriggerUpload?: () => void;
}

export function BentoGridDashboard({
  processedCanvas,
  rawImageCanvas,
  sourceWidth,
  sourceHeight,
  grid,
  onGridChange,
  paper,
  onPaperChange,
  mode,
  onModeChange,
  adjustments,
  onAdjustmentsChange,
  transform,
  onTransformChange,
  imageName,
  imageWidth,
  imageHeight,
  baseWidth,
  baseHeight,
  showCompare,
  onToggleCompare,
  isProcessing,
  showPage,
  onToggleShowPage,
  isMovingImage,
  onToggleMoveImage,
  onOpenPrint,
  onOpenExport,
  onExpandFocus,
  onUploadImage,
  onTriggerUpload,
}: BentoGridDashboardProps) {
  return (
    <div className="relative flex-1 w-full h-full overflow-y-auto bg-canvas p-3 sm:p-5 md:p-6 no-scrollbar">
      {/* Single restrained ambient wash. The canvas is the subject of this
          screen, so the backdrop stays neutral — no coloured orbs competing
          with the reference image's tonal values. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-accent/[0.04] to-transparent"
      />

      <div className="relative z-10 max-w-[1840px] mx-auto">
        {/* Bento grid: asymmetric multi-column card layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 auto-rows-auto">
          {/* 1. Hero Canvas Viewport (Spans 2 columns on desktop) */}
          <CanvasHeroBentoCard
            processedCanvas={processedCanvas}
            rawImageCanvas={rawImageCanvas}
            sourceWidth={sourceWidth}
            sourceHeight={sourceHeight}
            grid={grid}
            paper={paper}
            showCompare={showCompare}
            isProcessing={isProcessing}
            showPage={showPage}
            onToggleShowPage={onToggleShowPage}
            isMovingImage={isMovingImage}
            onToggleMoveImage={onToggleMoveImage}
            onPaperChange={onPaperChange}
            imageName={imageName}
            imageWidth={imageWidth}
            imageHeight={imageHeight}
            onExpandFullscreen={onExpandFocus}
            onUploadImage={onUploadImage}
            onTriggerUpload={onTriggerUpload}
            colSpan="col-span-1 md:col-span-2 lg:col-span-2 xl:col-span-2 row-span-2"
          />

          {/* 2. Image Fit & Custom Length Dimensions */}
          <ImageFitBentoCard
            paper={paper}
            imageWidth={imageWidth}
            imageHeight={imageHeight}
            onChange={onPaperChange}
            isMovingImage={isMovingImage}
            onToggleMoveImage={onToggleMoveImage}
            colSpan="col-span-1 lg:col-span-1 xl:col-span-1"
          />

          {/* 3. Grid Blueprint & Density (With Grid Number vs Grid Size with Units) */}
          <GridBlueprintBentoCard
            grid={grid}
            onChange={onGridChange}
            paper={paper}
            imageWidth={imageWidth}
            imageHeight={imageHeight}
            colSpan="col-span-1 lg:col-span-1 xl:col-span-1"
          />

          {/* 4. Physical Paper & Real-World Ruler */}
          <PaperRulerBentoCard
            paper={paper}
            imageWidth={imageWidth}
            imageHeight={imageHeight}
            rows={grid.rows}
            columns={grid.columns}
            onChange={onPaperChange}
            colSpan="col-span-1 lg:col-span-1 xl:col-span-1"
            grid={grid}
          />

          {/* 5. Tonal & Drawing Modes */}
          <ModesBentoCard
            currentMode={mode}
            onSelectMode={onModeChange}
            adjustments={adjustments}
            onAdjustmentsChange={onAdjustmentsChange}
            colSpan="col-span-1 lg:col-span-1 xl:col-span-1"
          />

          {/* 6. Crop, Orientation & Aspect Ratio */}
          <CropTransformBentoCard
            transform={transform}
            imageWidth={imageWidth}
            imageHeight={imageHeight}
            baseWidth={baseWidth}
            baseHeight={baseHeight}
            onChange={onTransformChange}
            colSpan="col-span-1 lg:col-span-1 xl:col-span-1"
          />

          {/* 7. Blueprint Specs & Export Actions */}
          <BlueprintStatsBentoCard
            grid={grid}
            paper={paper}
            mode={mode}
            imageWidth={imageWidth}
            imageHeight={imageHeight}
            onOpenPrint={onOpenPrint}
            onOpenExport={onOpenExport}
            showCompare={showCompare}
            onToggleCompare={onToggleCompare}
            colSpan="col-span-1 lg:col-span-1 xl:col-span-1"
          />
        </div>
      </div>
    </div>
  );
}
