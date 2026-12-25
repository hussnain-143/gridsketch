'use client';

import React, { useRef } from 'react';
import {
  Upload,
  RotateCcw,
  Undo2,
  Redo2,
  Printer,
  Download,
  SplitSquareVertical,
  Menu,
  LayoutGrid,
  Columns2,
  Maximize2,
  Image as ImageIcon,
  Sparkles,
} from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandLogo';

export type LayoutMode = 'bento' | 'split' | 'focus';

interface StudioHeaderProps {
  imageName: string;
  imageWidth: number;
  imageHeight: number;
  onUploadImage: (file: File) => void;
  onResetAll: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  showCompare: boolean;
  onToggleCompare: () => void;
  onOpenPrint: () => void;
  onOpenExport: () => void;
  layoutMode?: LayoutMode;
  onSelectLayout?: (mode: LayoutMode) => void;
  onOpenMobileDrawer?: () => void;
}

export function StudioHeader({
  imageName,
  imageWidth,
  imageHeight,
  onUploadImage,
  onResetAll,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  showCompare,
  onToggleCompare,
  onOpenPrint,
  onOpenExport,
  layoutMode = 'bento',
  onSelectLayout,
  onOpenMobileDrawer,
}: StudioHeaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadImage(file);
      e.target.value = '';
    }
  };

  const hasImage = !!imageWidth && !!imageHeight;

  return (
    <header
      className="no-print pt-[env(safe-area-inset-top)] h-[calc(3.5rem+env(safe-area-inset-top))] px-4 sm:px-5 flex items-center justify-between gap-3 select-none z-30 shrink-0 relative bg-canvas/95 backdrop-blur-xl border-b border-line"
    >
      {/* Hidden Native File Input */}
      <input
        id="studio-file-input"
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* ── LEFT: Brand Logo (Always Anchored Left) ── */}
      <div className="flex items-center shrink-0 min-w-0">
        <BrandLogo size="sm" badgeText="STUDIO" />
      </div>

      {/* ── CENTER: Architectural Image Status Chip ── */}
      <div className="hidden sm:flex items-center justify-center flex-1 min-w-0">
        {hasImage ? (
          <div className="flex items-center gap-2 h-9 px-3 rounded-md bg-surface border border-line text-xs text-muted max-w-full">
            <div className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse shrink-0" />
            <ImageIcon className="w-3.5 h-3.5 text-accent shrink-0" />
            <span className="font-medium text-strong truncate max-w-[140px] md:max-w-[200px]">
              {imageName || 'Active Reference'}
            </span>
            <span className="text-line">•</span>
            <span className="font-mono text-xs text-accent shrink-0">
              {imageWidth}×{imageHeight} px
            </span>
          </div>
        ) : (
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 h-9 px-3 rounded-md bg-surface hover:bg-raised border border-line hover:border-accent/40 text-xs text-muted hover:text-accent transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-accent" />
            <span>Empty Drafting Canvas • Tap to Upload</span>
          </button>
        )}
      </div>

      {/* ── RIGHT: Desktop Controls & Mobile Action Bar ── */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Quick Upload Button (Both Mobile & Desktop) */}
        <button
          onClick={() => fileInputRef.current?.click()}
          className="h-11 w-11 sm:h-10 sm:w-10 lg:w-auto lg:px-3 rounded-md bg-surface hover:bg-accent/10 border border-line hover:border-accent/40 text-accent transition-colors flex items-center justify-center lg:gap-2 text-xs font-semibold active:scale-[0.97] touch-manipulation cursor-pointer shrink-0"
          title="Upload Reference Photo"
        >
          <Upload className="w-4 h-4 stroke-[2]" />
          <span className="hidden lg:inline">Upload</span>
        </button>

        {/* Desktop Undo / Redo */}
        <div className="hidden md:flex items-center bg-surface border border-line rounded-md p-1 gap-1">
          <button
            onClick={onUndo}
            disabled={!canUndo}
            className={`h-8 w-8 flex items-center justify-center rounded-sm transition-colors ${ canUndo
                ? 'text-strong hover:bg-accent/15 hover:text-accent'
                : 'text-faint cursor-not-allowed'
            }`}
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            onClick={onRedo}
            disabled={!canRedo}
            className={`h-8 w-8 flex items-center justify-center rounded-sm transition-colors ${ canRedo
                ? 'text-strong hover:bg-accent/15 hover:text-accent'
                : 'text-faint cursor-not-allowed'
            }`}
            title="Redo (Ctrl+Y)"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>

        {/* Desktop Reset All */}
        <button
          onClick={onResetAll}
          className="hidden md:flex h-10 w-10 items-center justify-center rounded-md bg-surface hover:bg-accent/10 border border-line text-muted hover:text-strong transition-colors"
          title="Reset All Settings"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        {/* Desktop Layout Switcher */}
        {onSelectLayout && (
          <div className="hidden md:flex items-center bg-surface border border-line rounded-md p-1 gap-1">
            <button
              onClick={() => onSelectLayout('bento')}
              className={`h-8 w-8 flex items-center justify-center rounded-sm transition-colors ${ layoutMode === 'bento'
                  ? 'bg-accent text-oncolor'
                  : 'text-muted hover:text-strong hover:bg-accent/10'
              }`}
              title="Bento Grid Layout"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => onSelectLayout('split')}
              className={`h-8 w-8 flex items-center justify-center rounded-sm transition-colors ${ layoutMode === 'split'
                  ? 'bg-accent text-oncolor'
                  : 'text-muted hover:text-strong hover:bg-accent/10'
              }`}
              title="Studio Split Layout"
            >
              <Columns2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => onSelectLayout('focus')}
              className={`h-8 w-8 flex items-center justify-center rounded-sm transition-colors ${ layoutMode === 'focus'
                  ? 'bg-accent text-oncolor'
                  : 'text-muted hover:text-strong hover:bg-accent/10'
              }`}
              title="Focus Mode"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Compare Toggle (desktop; phones use the HUD hold-to-compare and the menu) */}
        {hasImage && (
          <button
            onClick={onToggleCompare}
            className={`hidden md:flex h-10 w-10 rounded-md border transition-colors active:scale-[0.97] items-center justify-center shrink-0 ${ showCompare
                ? 'bg-accent/20 text-accent border-accent/50'
                : 'bg-surface hover:bg-accent/10 text-accent border-line hover:border-accent/40'
            }`}
            title="Compare Before / After"
          >
            <SplitSquareVertical className="w-4 h-4 stroke-[2]" />
          </button>
        )}

        {/* Desktop Print Button */}
        {hasImage && (
          <button
            onClick={onOpenPrint}
            className="hidden md:flex h-10 w-10 items-center justify-center rounded-md bg-surface hover:bg-accent/10 border border-line hover:border-accent/40 text-accent transition-colors"
            title="Print Reference Sheet"
          >
            <Printer className="w-4 h-4" />
          </button>
        )}

        {/* Export Button — primary action, reachable on every breakpoint */}
        {hasImage && (
          <button
            onClick={onOpenExport}
            className="h-11 w-11 md:h-10 md:w-10 flex items-center justify-center rounded-md transition-colors active:scale-[0.97] bg-accent text-oncolor hover:bg-accent-lo font-semibold touch-manipulation cursor-pointer shrink-0"
            title="Export Artwork"
            aria-label="Export Artwork"
          >
            <Download className="w-4 h-4 stroke-[2.4]" />
          </button>
        )}

        {/* ── MOBILE MENU BUTTON ON THE RIGHT (Exact same size as Upload button, decreased menu icon) ── */}
        <button
          onClick={onOpenMobileDrawer}
          className="md:hidden h-11 w-11 rounded-md border border-line bg-surface text-accent hover:border-accent/50 hover:bg-accent/15 active:scale-[0.97] transition-colors shrink-0 flex items-center justify-center touch-manipulation cursor-pointer"
          title="Open Studio Menu"
          aria-label="Open Studio Menu"
        >
          <Menu className="w-4 h-4 stroke-[2]" />
        </button>
      </div>
    </header>
  );
}
