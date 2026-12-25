'use client';

import React, { useState } from 'react';
import {
  GridConfig,
  PaperConfig,
  GridSizeMode,
  GridSizeUnit,
  LabelMode,
} from '@/types/editor';
import { BentoCard } from './BentoCard';
import {
  Grid3X3,
  Hash,
  Ruler,
  Link2,
  Unlink2,
  Sliders,
  Sparkles,
  Type,
  EyeOff,
  Columns3,
  Rows3,
  Sun,
  Palette,
  FileSpreadsheet,
  Compass,
  Crosshair,
  Maximize2,
} from 'lucide-react';
import { RangeSlider } from '@/components/editor/common/RangeSlider';
import { SegmentedControl } from '@/components/editor/common/SegmentedControl';
import { calculatePaperGridScale } from '@/lib/image/paper-calculator';

interface GridBlueprintBentoCardProps {
  grid: GridConfig;
  onChange: (updates: Partial<GridConfig>) => void;
  paper?: PaperConfig;
  imageWidth?: number;
  imageHeight?: number;
  colSpan?: string;
}

const PRESET_GRIDS = [
  { label: '2×2', rows: 2, cols: 2 },
  { label: '4×4', rows: 4, cols: 4 },
  { label: '6×6', rows: 6, cols: 6 },
  { label: '8×8', rows: 8, cols: 8 },
  { label: '10×10', rows: 10, cols: 10 },
  { label: '12×12', rows: 12, cols: 12 },
  { label: '16×16', rows: 16, cols: 16 },
  { label: '20×20', rows: 20, cols: 20 },
];

const PRESET_SIZES: Record<GridSizeUnit, number[]> = {
  mm: [10, 15, 20, 25, 30, 40, 50],
  cm: [1, 1.5, 2, 2.5, 3, 5],
  in: [0.5, 0.75, 1, 1.25, 1.5, 2],
  px: [50, 75, 100, 150, 200, 300],
};

// Grid-line colours chosen for legibility as an overlay on a photographic
// reference, not for brand match: white and black cover most tonal ranges,
// grey sits between them, red and cyan stay visible on busy mid-tones.
const SWATCH_COLORS = [
  { hex: '#ffffff', name: 'White' },
  { hex: '#000000', name: 'Black' },
  { hex: '#808080', name: 'Mid Grey' },
  { hex: '#ff3b30', name: 'Red' },
  { hex: '#00e5ff', name: 'Cyan' },
];

export function GridBlueprintBentoCard({
  grid,
  onChange,
  paper,
  imageWidth = 800,
  imageHeight = 800,
  colSpan = '',
}: GridBlueprintBentoCardProps) {
  // Tab and unit are derived from the grid itself so undo, redo, presets and
  // Reset All all land the card on the state the canvas is actually showing.
  const activeTab: GridSizeMode = grid.gridMode || 'number';
  const sizeUnit: GridSizeUnit = grid.sizeUnit || 'mm';

  const safePaper: PaperConfig = paper || {
    preset: 'A4',
    orientation: 'portrait',
    customWidthMm: 210,
    customHeightMm: 297,
    fitMode: 'cover',
    fitAlignment: 'center',
  };

  // Paper scale analysis for computing physical grid dimensions
  const scaleAnalysis = calculatePaperGridScale(
    imageWidth,
    imageHeight,
    grid.rows,
    grid.columns,
    safePaper,
    0,
    grid
  );

  const suggestedCellSize = (unit: GridSizeUnit): number => {
    if (unit === 'mm') return Math.round(scaleAnalysis.cellWidthMm) || 25;
    if (unit === 'cm') return parseFloat((scaleAnalysis.cellWidthMm / 10).toFixed(1)) || 2.5;
    if (unit === 'in') return parseFloat(scaleAnalysis.cellWidthIn.toFixed(2)) || 1.0;
    return Math.round(imageWidth / Math.max(1, grid.columns)) || 100;
  };

  // The number field is the one piece of local state: it holds what the user
  // is typing before it is valid, and follows the grid whenever that changes
  // from elsewhere.
  const [targetCellSize, setTargetCellSize] = useState<number>(
    () => grid.cellSize ?? suggestedCellSize(sizeUnit)
  );
  const [syncedCellSize, setSyncedCellSize] = useState<number | undefined>(grid.cellSize);
  if (grid.cellSize !== syncedCellSize) {
    setSyncedCellSize(grid.cellSize);
    if (typeof grid.cellSize === 'number' && grid.cellSize > 0) {
      setTargetCellSize(grid.cellSize);
    }
  }

  const getCellSizeInMm = (val: number, unit: GridSizeUnit): number => {
    switch (unit) {
      case 'mm':
        return val;
      case 'cm':
        return val * 10;
      case 'in':
        return val * 25.4;
      case 'px': {
        const ratio = scaleAnalysis.printableWidthMm / Math.max(1, imageWidth);
        return val * ratio;
      }
    }
  };

  const convertFromMm = (mm: number, unit: GridSizeUnit): number => {
    switch (unit) {
      case 'mm':
        return Math.round(mm);
      case 'cm':
        return parseFloat((mm / 10).toFixed(1));
      case 'in':
        return parseFloat((mm / 25.4).toFixed(2));
      case 'px': {
        const ratio = imageWidth / Math.max(1, scaleAnalysis.printableWidthMm);
        return Math.round(mm * ratio);
      }
    }
  };

  const handleUnitChange = (newUnit: GridSizeUnit) => {
    const currentMm = getCellSizeInMm(targetCellSize, sizeUnit);
    const converted = convertFromMm(currentMm, newUnit);
    setTargetCellSize(converted);
    applyCellSize(converted, newUnit);
  };

  const applyCellSize = (sizeVal: number, unit: GridSizeUnit) => {
    const validSize = Math.max(0.1, sizeVal);
    setTargetCellSize(validSize);

    let newCols = grid.columns;
    let newRows = grid.rows;

    if (unit === 'px') {
      newCols = Math.max(1, Math.min(100, Math.ceil(imageWidth / validSize)));
      newRows = Math.max(1, Math.min(100, Math.ceil(imageHeight / validSize)));
    } else {
      const targetMm = getCellSizeInMm(validSize, unit);
      if (targetMm > 0) {
        const paperW = scaleAnalysis.paperWidthMm;
        const paperH = scaleAnalysis.paperHeightMm;

        // Directly compute integer columns and rows matching the target physical pitch
        // Main cells will be EXACTLY targetMm. Last column & row take the remaining space!
        newCols = Math.max(1, Math.min(100, Math.ceil(paperW / targetMm)));
        newRows = Math.max(1, Math.min(100, Math.ceil(paperH / targetMm)));
      }
    }

    onChange({
      columns: newCols,
      rows: newRows,
      cellSize: validSize,
      sizeUnit: unit,
      gridMode: 'size',
      lockAspectRatio: true,
      exactCellSize: true,
    });
  };

  const handlePresetSelect = (preset: typeof PRESET_GRIDS[0]) => {
    onChange({ rows: preset.rows, columns: preset.cols, gridMode: 'number', exactCellSize: false });
  };

  const handleColsChange = (cols: number) => {
    if (grid.lockAspectRatio) {
      const ratio = scaleAnalysis.paperHeightMm / Math.max(1, scaleAnalysis.paperWidthMm);
      const newRows = Math.max(1, Math.min(40, Math.round(cols * ratio)));
      onChange({ columns: cols, rows: newRows, gridMode: 'number', exactCellSize: false });
    } else {
      onChange({ columns: cols, gridMode: 'number', exactCellSize: false });
    }
  };

  const handleRowsChange = (rows: number) => {
    if (grid.lockAspectRatio) {
      const ratio = scaleAnalysis.paperWidthMm / Math.max(1, scaleAnalysis.paperHeightMm);
      const newCols = Math.max(1, Math.min(40, Math.round(rows * ratio)));
      onChange({ rows, columns: newCols, gridMode: 'number', exactCellSize: false });
    } else {
      onChange({ rows, gridMode: 'number', exactCellSize: false });
    }
  };

  return (
    <BentoCard
      title="Grid Overlay"
      icon={Grid3X3}
      badge={
        activeTab === 'number'
          ? `${grid.columns} × ${grid.rows}`
          : `${targetCellSize} ${sizeUnit}`
      }
      colSpan={colSpan}
    >
      {/* Primary Sub-Tabs: Grid Number vs Grid Size with Units (Icons Only) */}
      <div className="mb-1">
        <SegmentedControl
          options={[
            { value: 'number', label: 'Grid Divisions (Count)', icon: Hash },
            { value: 'size', label: `Grid Cell Dimensions (${sizeUnit})`, icon: Ruler },
          ]}
          value={activeTab}
          onChange={(val) => {
            const nextMode = val as GridSizeMode;
            if (nextMode === 'size') {
              applyCellSize(targetCellSize, sizeUnit);
            } else {
              onChange({ gridMode: nextMode, exactCellSize: false });
            }
          }}
          cols={2}
          iconsOnly={true}
          size="sm"
        />
      </div>

      {/* OPTION 1: GRID NUMBER (COUNT / DIVISIONS MODE) */}
      {activeTab === 'number' && (
        <div className="space-y-3">
          {/* Quick Density Presets */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="flex items-center gap-1.5 text-accent" title="Preset Grid Divisions">
                <Grid3X3 className="w-3.5 h-3.5" />
              </span>
              <span className="text-xs text-accent font-mono font-bold">
                {grid.columns} × {grid.rows}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {PRESET_GRIDS.map((preset) => {
                const isSelected = grid.rows === preset.rows && grid.columns === preset.cols;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => handlePresetSelect(preset)}
                    className={`py-1.5 rounded-lg text-xs font-mono transition-all border ${ isSelected
                        ? 'bg-accent text-oncolor font-bold border-accent'
                        : 'bg-surface hover:bg-accent/10 border-hairline text-muted hover:text-strong'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sliders: Columns & Rows with Pure Icon Headers */}
          <div className="space-y-3 p-3 rounded-xl bg-sunken backdrop-blur-xl border border-hairline shadow-e2">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-accent" title="Columns & Rows Division">
                <Columns3 className="w-3.5 h-3.5" />
              </span>
              <button
                type="button"
                onClick={() => onChange({ lockAspectRatio: !grid.lockAspectRatio })}
                className={`p-1 rounded-md border transition-all ${ grid.lockAspectRatio
                    ? 'bg-accent/20 text-accent border-accent/50'
                    : 'bg-surface text-muted border-hairline hover:text-strong'
                }`}
                title={grid.lockAspectRatio ? 'Unlock 1:1 Square Cells' : 'Lock 1:1 Square Cells'}
              >
                {grid.lockAspectRatio ? <Link2 className="w-3.5 h-3.5 text-accent" /> : <Unlink2 className="w-3.5 h-3.5" />}
              </button>
            </div>

            <RangeSlider
              label="Columns"
              icon={Columns3}
              value={grid.columns}
              min={1}
              max={40}
              step={1}
              onChange={handleColsChange}
            />

            <RangeSlider
              label="Rows"
              icon={Rows3}
              value={grid.rows}
              min={1}
              max={40}
              step={1}
              onChange={handleRowsChange}
            />
          </div>
        </div>
      )}

      {/* OPTION 2: GRID SIZE WITH UNITS (PHYSICAL DIMENSION MODE) */}
      {activeTab === 'size' && (
        <div className="space-y-3">
          {/* Measurement Unit Selector */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="flex items-center gap-1 text-accent" title="Measurement Unit">
                <Ruler className="w-3.5 h-3.5" />
              </span>
              <span className="text-2xs text-accent font-mono">
                {safePaper.preset} Standard
              </span>
            </div>

            <SegmentedControl
              options={[
                { value: 'mm', label: 'MM' },
                { value: 'cm', label: 'CM' },
                { value: 'in', label: 'IN' },
                { value: 'px', label: 'PX' },
              ]}
              value={sizeUnit}
              onChange={(u) => handleUnitChange(u as GridSizeUnit)}
              cols={4}
              size="sm"
            />
          </div>

          {/* Quick Size Presets for Current Unit */}
          <div>
            <div className="flex items-center gap-1 mb-1.5 text-accent" title={`Quick Size Presets (${sizeUnit})`}>
              <Sparkles className="w-3.5 h-3.5" />
              <span className="text-2xs font-mono text-accent/80">{sizeUnit}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_SIZES[sizeUnit].map((sz) => {
                const active = Math.abs(targetCellSize - sz) < 0.05;
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => applyCellSize(sz, sizeUnit)}
                    className={`py-1 px-2.5 rounded-lg text-xs font-mono font-medium transition-all border ${ active
                        ? 'bg-accent text-oncolor font-bold border-accent scale-[1.03]'
                        : 'bg-surface hover:bg-accent/10 border-hairline text-muted hover:text-strong'
                    }`}
                  >
                    {sz} {sizeUnit}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Cell Dimension Input */}
          <div className="space-y-3 p-3 rounded-xl bg-sunken backdrop-blur-xl border border-hairline shadow-e2">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-accent" title={`Cell Dimension (${sizeUnit})`}>
                <Sliders className="w-3.5 h-3.5" />
                <span className="text-2xs font-mono text-accent/80">{sizeUnit}</span>
              </span>
              <button
                type="button"
                onClick={() => onChange({ lockAspectRatio: !grid.lockAspectRatio })}
                className={`p-1 rounded-md border transition-all ${ grid.lockAspectRatio
                    ? 'bg-accent/20 text-accent border-accent/50'
                    : 'bg-surface text-muted border-hairline hover:text-strong'
                }`}
                title={grid.lockAspectRatio ? 'Unlock Square 1:1 Ratio' : 'Lock Square 1:1 Ratio'}
              >
                {grid.lockAspectRatio ? <Link2 className="w-3.5 h-3.5 text-accent" /> : <Unlink2 className="w-3.5 h-3.5" />}
              </button>
            </div>

            <div className="relative">
              <input
                type="number"
                step={sizeUnit === 'mm' || sizeUnit === 'px' ? '1' : '0.1'}
                min="0.1"
                max={sizeUnit === 'px' ? 1000 : 200}
                value={targetCellSize}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  if (!Number.isFinite(val) || val <= 0) {
                    setTargetCellSize(Number.isFinite(val) ? val : 0);
                    return;
                  }
                  applyCellSize(val, sizeUnit);
                }}
                onBlur={() => {
                  if (!(targetCellSize > 0)) applyCellSize(suggestedCellSize(sizeUnit), sizeUnit);
                }}
                inputMode="decimal"
                className="w-full glass-input rounded-xl px-3 py-2 text-strong font-mono text-sm font-bold focus:outline-none transition-colors pr-12"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-bold text-accent uppercase pointer-events-none">
                {sizeUnit}
              </span>
            </div>

            {/* Computed Grid Breakdown Glass Card */}
            <div className="p-3 rounded-xl bg-surface backdrop-blur-md border border-hairline space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-muted">
                <span className="flex items-center gap-1.5 text-accent" title="Resulting Grid Matrix">
                  <Grid3X3 className="w-3.5 h-3.5" />
                  <span className="font-semibold text-strong">Grid Matrix</span>
                </span>
                <strong className="text-accent font-mono text-xs font-bold">
                  {grid.columns} × {grid.rows} ({grid.columns * grid.rows} cells)
                </strong>
              </div>

              <div className="flex items-center justify-between text-muted text-2xs">
                <span className="flex items-center gap-1.5 text-accent" title="Physical Size on Paper">
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Exact Cell Pitch</span>
                </span>
                <span className="font-mono text-strong font-semibold bg-accent/15 px-2 py-0.5 rounded-md border border-accent/30">
                  {targetCellSize} × {targetCellSize} {sizeUnit} · Exact Match
                </span>
              </div>

              {scaleAnalysis.remainderColMm !== undefined && scaleAnalysis.remainderRowMm !== undefined && (
                <div className="flex items-center justify-between text-2xs text-muted">
                  <span className="flex items-center gap-1.5 text-accent" title="Remaining Space in Edge Cells">
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Edge Remainder</span>
                  </span>
                  <span className="font-mono text-accent font-medium">
                    Col: {scaleAnalysis.remainderColMm.toFixed(1)} mm · Row: {scaleAnalysis.remainderRowMm.toFixed(1)} mm
                  </span>
                </div>
              )}

              <div className="text-2xs text-accent pt-1.5 border-t border-hairline flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3 text-accent shrink-0" />
                  <span>Rule lines every {targetCellSize} {sizeUnit}</span>
                </span>
                <span className="font-mono text-2xs text-muted">{safePaper.preset} ({safePaper.orientation})</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Guides, Diagonals & Crosshairs */}
      <div className="space-y-2 p-3 rounded-xl bg-sunken backdrop-blur-xl border border-hairline shadow-e2">
        <div className="flex items-center justify-between text-xs">
          <span className="flex items-center gap-1.5 text-accent font-semibold text-xs uppercase tracking-wider">
            <Compass className="w-3.5 h-3.5 text-accent" />
            <span>Guides & Diagonals</span>
          </span>
          <span className="text-2xs text-muted font-mono">
            {grid.showDiagonals ? 'Cell Diagonals' : grid.showFullDiagonals ? 'Full Diagonals' : 'Clean'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {/* Diagonal Cross (X in Each Square) */}
          <button
            type="button"
            onClick={() => onChange({ showDiagonals: !grid.showDiagonals })}
            aria-pressed={grid.showDiagonals}
            className={`flex items-center justify-between p-2 rounded-xl border transition-all text-left ${ grid.showDiagonals
                ? 'bg-accent/20 border-accent/50 text-strong'
                : 'bg-surface border-hairline text-muted hover:text-strong'
            }`}
          >
            <div className="min-w-0">
              <div className="text-xs font-semibold leading-tight">Cell Diagonals</div>
              <div className="text-2xs text-muted leading-tight mt-0.5">X in every square</div>
            </div>
            <div
              className={`w-3.5 h-3.5 rounded-full border transition-colors shrink-0 ml-1 flex items-center justify-center ${ grid.showDiagonals
                  ? 'bg-accent border-accent'
                  : 'border-accent/40 bg-transparent'
              }`}
            >
              {grid.showDiagonals && <div className="w-1.5 h-1.5 rounded-full bg-canvas" />}
            </div>
          </button>

          {/* Full Canvas Diagonals (Corner-to-Corner) */}
          <button
            type="button"
            onClick={() => onChange({ showFullDiagonals: !grid.showFullDiagonals })}
            aria-pressed={grid.showFullDiagonals}
            className={`flex items-center justify-between p-2 rounded-xl border transition-all text-left ${ grid.showFullDiagonals
                ? 'bg-accent/20 border-accent/50 text-strong'
                : 'bg-surface border-hairline text-muted hover:text-strong'
            }`}
          >
            <div className="min-w-0">
              <div className="text-xs font-semibold leading-tight">Full Diagonals</div>
              <div className="text-2xs text-muted leading-tight mt-0.5">Corner-to-corner</div>
            </div>
            <div
              className={`w-3.5 h-3.5 rounded-full border transition-colors shrink-0 ml-1 flex items-center justify-center ${ grid.showFullDiagonals
                  ? 'bg-accent border-accent'
                  : 'border-accent/40 bg-transparent'
              }`}
            >
              {grid.showFullDiagonals && <div className="w-1.5 h-1.5 rounded-full bg-canvas" />}
            </div>
          </button>
        </div>

        {/* Center Crosshairs & Subdivisions in a Dual Row */}
        <div className="grid grid-cols-2 gap-1.5 pt-1">
          {/* Center Crosshairs */}
          <button
            type="button"
            onClick={() => onChange({ showCenterLines: !grid.showCenterLines })}
            aria-pressed={grid.showCenterLines}
            className={`flex items-center justify-between gap-1 p-2 rounded-xl border transition-all text-left ${ grid.showCenterLines
                ? 'bg-accent/20 border-accent/50 text-strong'
                : 'bg-surface border-hairline text-muted hover:text-strong'
            }`}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <Crosshair className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
              <span className="text-xs font-semibold truncate">Center</span>
            </div>
            <div
              className={`w-3 h-3 rounded-full border transition-colors shrink-0 ${ grid.showCenterLines ? 'bg-accent border-accent' : 'border-accent/40'
              }`}
            />
          </button>

          {/* Subdivisions / Light Lines */}
          <div className="p-1 rounded-xl bg-surface border border-hairline flex items-center justify-between gap-1">
            <span className="text-2xs text-muted pl-1 font-mono shrink-0">Sub</span>
            <div className="flex items-center gap-0.5 shrink-0">
              {([1, 2, 4] as (1 | 2 | 4)[]).map((sub) => {
                const active = (grid.subdivisions || 1) === sub;
                return (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => onChange({ subdivisions: sub })}
                    className={`py-0.5 px-1.5 rounded-md text-2xs font-mono transition-all ${ active
                        ? 'bg-accent text-oncolor font-bold'
                        : 'text-muted hover:text-strong'
                    }`}
                  >
                    {sub === 1 ? 'Off' : `${sub}×`}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Line Thickness & Opacity (Shared) with Pure Icon Sliders */}
      <div className="space-y-3 p-3 rounded-xl bg-sunken backdrop-blur-xl border border-hairline shadow-e2">
        <RangeSlider
          label="Thickness"
          icon={Sliders}
          value={grid.thickness}
          min={1}
          max={8}
          step={1}
          formatValue={(v) => `${v}px`}
          onChange={(val) => onChange({ thickness: val })}
        />

        <RangeSlider
          label="Opacity"
          icon={Sun}
          value={Math.round(grid.opacity * 100)}
          min={10}
          max={100}
          step={5}
          formatValue={(v) => `${v}%`}
          onChange={(val) => onChange({ opacity: val / 100 })}
        />
      </div>

      {/* Labels & Colors (Shared) */}
      <div className="grid grid-cols-2 gap-2">
        {/* Label Mode */}
        <div className="p-3 rounded-xl bg-sunken backdrop-blur-xl border border-hairline">
          <div className="flex items-center mb-1.5 text-accent" title="Grid Cell Labels">
            <Type className="w-3.5 h-3.5" />
          </div>
          <SegmentedControl
            options={[
              { value: 'alphanumeric', label: 'Alphanumeric (A1)', icon: Type },
              { value: 'numeric', label: 'Numeric (1,2)', icon: Hash },
              { value: 'none', label: 'Labels Off', icon: EyeOff },
            ]}
            value={grid.labelMode}
            onChange={(val) => onChange({ labelMode: val as LabelMode })}
            cols={3}
            iconsOnly={true}
          />
        </div>

        {/* Line Color Swatches */}
        <div className="p-3 rounded-xl bg-sunken backdrop-blur-xl border border-hairline">
          <div className="flex items-center justify-between mb-1.5">
            <span className="flex items-center gap-1 text-accent" title="Grid Line Color">
              <Palette className="w-3.5 h-3.5" />
            </span>
            <input
              type="color"
              value={grid.color.startsWith('#') ? grid.color : '#ffffff'}
              onChange={(e) => onChange({ color: e.target.value, labelColor: e.target.value })}
              className="w-4 h-4 rounded cursor-pointer bg-transparent border-0 p-0"
              title="Custom color"
            />
          </div>
          <div className="flex items-center gap-1.5">
            {SWATCH_COLORS.map((c) => {
              const active = grid.color.toLowerCase() === c.hex.toLowerCase();
              return (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => onChange({ color: c.hex, labelColor: c.hex })}
                  className={`w-5 h-5 rounded-md border transition-transform ${ active
                      ? 'scale-110 border-accent ring-2 ring-accent/40'
                      : 'border-accent/40'
                  }`}
                  style={{ backgroundColor: c.hex }}
                  title={c.name}
                />
              );
            })}
          </div>
        </div>
      </div>
    </BentoCard>
  );
}
