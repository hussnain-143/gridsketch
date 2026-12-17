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
import {
  Grid3X3,
  Scaling,
  Ruler,
  SunMoon,
  Crop as CropIcon,
  ChevronDown,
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
  isMovingImage?: boolean;
  onToggleMoveImage?: () => void;
  isOpen: boolean;
  onToggleOpen: () => void;
  activeTab: MobileEditTab;
  onSelectTab: (tab: MobileEditTab) => void;
}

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
  isMovingImage,
  onToggleMoveImage,
  isOpen,
  onToggleOpen,
  activeTab,
  onSelectTab,
}: MobileEditDrawerProps) {
  // While repositioning the photo the expanded sheet collapses so the canvas
  // is visible — but the tab bar itself stays put. Hiding the whole drawer
  // removed the only way back out of move mode.
  const showPanel = isOpen && !isMovingImage;

  const tabs: { id: MobileEditTab; label: string; icon: React.ElementType }[] = [
    { id: 'grid', label: 'Grid', icon: Grid3X3 },
    { id: 'frame', label: 'Frame', icon: Scaling },
    { id: 'paper', label: 'Paper', icon: Ruler },
    { id: 'mode', label: 'Mode', icon: SunMoon },
    { id: 'transform', label: 'Crop', icon: CropIcon },
  ];

  return (
    <div
      className="md:hidden no-print fixed inset-x-0 bottom-0 z-40 flex flex-col pointer-events-none transition-all duration-300 ease-in-out"
    >
      {/* Contextual Bottom Sheet Container (pointer-events-auto) */}
      <div
        className={`w-full pointer-events-auto transition-all duration-300 ease-in-out flex flex-col shadow-e4 bg-surface ${ showPanel
            ? 'h-[58dvh] max-h-[520px] rounded-t-3xl border-t border-line'
            : 'h-auto rounded-none border-t border-line'
        }`}
      >
        {/* Expanded Drawer Top Header with Drag Handle & Close.
            Gated on showPanel, not isOpen: in move mode the panel collapses
            and this header would otherwise render a second, redundant tab row
            above the tab bar. */}
        {showPanel && (
          <div className="pt-2 px-3 pb-2 border-b border-line bg-sunken/90 shrink-0 flex flex-col gap-1.5">
            {/* Centered Drag Indicator Handle */}
            <div
              onClick={onToggleOpen}
              className="w-12 h-1 rounded-full bg-line-strong mx-auto cursor-pointer hover:bg-accent transition-colors"
            />

            {/* Quick Tab Selector Ribbon */}
            <div className="flex items-center justify-between gap-1 pt-1">
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar flex-1 pr-1">
                {tabs.map((tab) => {
                  const isActive = activeTab === tab.id;
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => onSelectTab(tab.id)}
                      className={`flex items-center gap-1.5 py-1.5 px-3 rounded-xl text-xs font-semibold shrink-0 transition-all ${ isActive
                          ? 'bg-accent text-oncolor font-bold shadow-e2'
                          : 'bg-surface text-muted hover:text-strong border border-line'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Action Buttons: Minimize Drawer */}
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={onToggleOpen}
                  className="p-1.5 rounded-xl bg-surface border border-line text-accent hover:bg-accent/10 active:scale-95 transition-all"
                  title="Minimize Drawer"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Scrollable Contextual Tool Panel Content (when sheet is open) */}
        {showPanel ? (
          <div className="flex-1 overflow-y-auto p-3 pb-[max(calc(env(safe-area-inset-bottom)+36px),56px)] no-scrollbar bg-surface">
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
              />
            )}
          </div>
        ) : (
          /* Minimized bottom tool dock. Every tab carries its label, not just
             the active one — five unlabelled glyphs made the user guess, and
             the active-only label also changed the row height on each tap. */
          <nav
            aria-label="Editor tools"
            className="flex items-stretch justify-around gap-0.5 px-1.5 py-1 pb-[max(env(safe-area-inset-bottom),10px)] bg-surface border-t border-line"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    if (isOpen && activeTab === tab.id) {
                      onToggleOpen();
                    } else {
                      onSelectTab(tab.id);
                    }
                  }}
                  aria-pressed={isActive}
                  className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-1 rounded-lg py-1.5 transition-colors active:scale-95 touch-manipulation cursor-pointer ${
                    isActive ? 'bg-accent/10 text-accent' : 'text-muted hover:text-strong'
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 shrink-0 ${isActive ? 'stroke-[2.2]' : 'stroke-[1.8]'}`}
                    aria-hidden="true"
                  />
                  <span
                    className={`text-2xs leading-none truncate max-w-full ${
                      isActive ? 'font-semibold' : 'font-medium'
                    }`}
                  >
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </nav>
        )}
      </div>
    </div>
  );
}
