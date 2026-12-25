'use client';

import React from 'react';
import {
  GridConfig,
  PaperConfig,
  FilterMode,
  TransformConfig,
  AdjustmentConfig,
} from '@/types/editor';
import { ImageFitBentoCard } from './bento/ImageFitBentoCard';
import { GridBlueprintBentoCard } from './bento/GridBlueprintBentoCard';
import { PaperRulerBentoCard } from './bento/PaperRulerBentoCard';
import { ModesBentoCard } from './bento/ModesBentoCard';
import { CropTransformBentoCard } from './bento/CropTransformBentoCard';
import { BentoCardVariantContext } from './bento/BentoCard';
import {
  Grid3X3,
  Scaling,
  Ruler,
  SunMoon,
  Crop as CropIcon,
  ChevronDown,
  Undo2,
  Redo2,
} from 'lucide-react';

export type MobileEditTab = 'grid' | 'frame' | 'paper' | 'mode' | 'transform';

interface MobileEditDrawerProps {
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
  imageWidth: number;
  imageHeight: number;
  baseWidth?: number;
  baseHeight?: number;
  isMovingImage?: boolean;
  onToggleMoveImage?: () => void;
  isOpen: boolean;
  onToggleOpen: () => void;
  activeTab: MobileEditTab;
  onSelectTab: (tab: MobileEditTab) => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
}

const TABS: { id: MobileEditTab; label: string; icon: React.ElementType }[] = [
  { id: 'grid', label: 'Grid', icon: Grid3X3 },
  { id: 'frame', label: 'Frame', icon: Scaling },
  { id: 'paper', label: 'Paper', icon: Ruler },
  { id: 'mode', label: 'Mode', icon: SunMoon },
  { id: 'transform', label: 'Crop', icon: CropIcon },
];

/**
 * Phone editing sheet. Rendered in the normal flow under the canvas (not
 * fixed over it) so opening it shrinks the canvas viewport and the page
 * re-fits into the space that is actually visible, instead of hiding the
 * image behind the sheet.
 */
export function MobileEditDrawer({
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
  imageWidth,
  imageHeight,
  baseWidth,
  baseHeight,
  isMovingImage,
  onToggleMoveImage,
  isOpen,
  onToggleOpen,
  activeTab,
  onSelectTab,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
}: MobileEditDrawerProps) {
  // While repositioning the photo the expanded sheet collapses so the canvas
  // is visible — but the tab bar itself stays put. Hiding the whole drawer
  // removed the only way back out of move mode.
  const showPanel = isOpen && !isMovingImage;

  return (
    <div
      className={`no-print shrink-0 w-full flex flex-col bg-surface border-t border-line shadow-e4 transition-[height] duration-300 ease-in-out ${
        showPanel ? 'h-[52dvh] max-h-[520px] rounded-t-2xl' : 'h-auto'
      }`}
    >
      {showPanel ? (
        <>
          {/* Sheet header. Row 1: undo/redo · handle · minimise. Row 2: full-width
              tab ribbon — sharing one row clipped the last tabs on narrow phones. */}
          <div className="pt-1.5 px-3 pb-2 border-b border-line bg-sunken/90 shrink-0 flex flex-col gap-1.5">
            <div className="grid grid-cols-[1fr_auto_1fr] items-center">
              <div className="flex items-center gap-1">
                {onUndo && (
                  <button
                    type="button"
                    onClick={onUndo}
                    disabled={!canUndo}
                    aria-label="Undo"
                    title="Undo"
                    className={`min-h-9 min-w-9 p-1.5 rounded-xl border flex items-center justify-center transition-all touch-manipulation ${
                      canUndo
                        ? 'bg-surface border-line text-strong active:scale-95'
                        : 'bg-transparent border-transparent text-faint'
                    }`}
                  >
                    <Undo2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
                {onRedo && (
                  <button
                    type="button"
                    onClick={onRedo}
                    disabled={!canRedo}
                    aria-label="Redo"
                    title="Redo"
                    className={`min-h-9 min-w-9 p-1.5 rounded-xl border flex items-center justify-center transition-all touch-manipulation ${
                      canRedo
                        ? 'bg-surface border-line text-strong active:scale-95'
                        : 'bg-transparent border-transparent text-faint'
                    }`}
                  >
                    <Redo2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={onToggleOpen}
                aria-label="Minimize editing panel"
                className="h-9 px-4 flex items-center justify-center cursor-pointer touch-manipulation group"
              >
                <span className="block w-12 h-1 rounded-full bg-line-strong group-hover:bg-accent transition-colors" />
              </button>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onToggleOpen}
                  className="min-h-9 min-w-9 p-1.5 rounded-xl bg-surface border border-line text-accent hover:bg-accent/10 active:scale-95 transition-all touch-manipulation flex items-center justify-center"
                  title="Minimize panel"
                  aria-label="Minimize panel"
                >
                  <ChevronDown className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar -mx-1 px-1" role="tablist" aria-label="Editor tools">
              {TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => onSelectTab(tab.id)}
                    ref={(el) => {
                      if (isActive && el) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
                    }}
                    className={`flex-1 flex items-center justify-center gap-1.5 min-h-9 py-1.5 px-3 rounded-xl text-xs font-semibold shrink-0 transition-all touch-manipulation ${
                      isActive
                        ? 'bg-accent text-oncolor font-bold shadow-e2'
                        : 'bg-surface text-muted hover:text-strong border border-line'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Panel body — cards render chrome-less here; the tab names the panel. */}
          <div className="flex-1 overflow-y-auto overscroll-contain px-4 pt-3 pb-[max(calc(env(safe-area-inset-bottom)+16px),24px)] no-scrollbar bg-surface">
            <BentoCardVariantContext.Provider value="plain">
              {activeTab === 'grid' && (
                <GridBlueprintBentoCard
                  grid={grid}
                  onChange={onGridChange}
                  paper={paper}
                  imageWidth={imageWidth}
                  imageHeight={imageHeight}
                />
              )}

              {activeTab === 'frame' && (
                <ImageFitBentoCard
                  paper={paper}
                  imageWidth={imageWidth}
                  imageHeight={imageHeight}
                  onChange={onPaperChange}
                  isMovingImage={isMovingImage}
                  onToggleMoveImage={onToggleMoveImage}
                />
              )}

              {activeTab === 'paper' && (
                <PaperRulerBentoCard
                  paper={paper}
                  imageWidth={imageWidth}
                  imageHeight={imageHeight}
                  rows={grid.rows}
                  columns={grid.columns}
                  onChange={onPaperChange}
                  grid={grid}
                />
              )}

              {activeTab === 'mode' && (
                <ModesBentoCard
                  currentMode={mode}
                  onSelectMode={onModeChange}
                  adjustments={adjustments}
                  onAdjustmentsChange={onAdjustmentsChange}
                />
              )}

              {activeTab === 'transform' && (
                <CropTransformBentoCard
                  transform={transform}
                  onChange={onTransformChange}
                  imageWidth={imageWidth}
                  imageHeight={imageHeight}
                  baseWidth={baseWidth}
                  baseHeight={baseHeight}
                />
              )}
            </BentoCardVariantContext.Provider>
          </div>
        </>
      ) : (
        /* Minimised bottom tool dock. Every tab carries its label — five
           unlabelled glyphs made the user guess. */
        <nav
          aria-label="Editor tools"
          className="flex items-stretch justify-around gap-0.5 px-1.5 pt-1 pb-[max(env(safe-area-inset-bottom),8px)] bg-surface"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  if (isOpen && activeTab === tab.id) {
                    onToggleOpen();
                  } else {
                    onSelectTab(tab.id);
                  }
                }}
                aria-pressed={isActive}
                className={`flex-1 min-w-0 min-h-12 flex flex-col items-center justify-center gap-1 rounded-lg py-1.5 transition-colors active:scale-95 touch-manipulation cursor-pointer ${
                  isActive ? 'bg-accent/10 text-accent' : 'text-muted hover:text-strong'
                }`}
              >
                <Icon
                  className={`w-5 h-5 shrink-0 ${isActive ? 'stroke-[2.2]' : 'stroke-[1.8]'}`}
                  aria-hidden="true"
                />
                <span className={`text-2xs leading-none truncate max-w-full ${isActive ? 'font-semibold' : 'font-medium'}`}>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}
