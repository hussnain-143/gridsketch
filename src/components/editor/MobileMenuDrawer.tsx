'use client';

import React, { useRef } from 'react';
import {
  X,
  Upload,
  RotateCcw,
  Undo2,
  Redo2,
  Printer,
  Download,
  SplitSquareVertical,
  ShieldCheck,
} from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandLogo';

interface MobileMenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onTriggerUpload: () => void;
  onUploadImage?: (file: File) => void;
  currentImageName?: string;
  onResetAll: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onOpenPrint: () => void;
  onOpenExport: () => void;
  showCompare: boolean;
  onToggleCompare: () => void;
  onOpenPermissions?: () => void;
}

export function MobileMenuDrawer({
  isOpen,
  onClose,
  onTriggerUpload,
  onUploadImage,
  currentImageName,
  onResetAll,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onOpenPrint,
  onOpenExport,
  showCompare,
  onToggleCompare,
  onOpenPermissions,
}: MobileMenuDrawerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (onUploadImage) {
        onUploadImage(file);
      } else {
        onTriggerUpload();
      }
      e.target.value = '';
      onClose();
    }
  };

  const handleBackdropClick = (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex justify-end no-print">
      {/* Hidden Dedicated File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Backdrop */}
      <div
        role="button"
        tabIndex={0}
        aria-label="Close menu backdrop"
        className="absolute inset-0 bg-black/80 backdrop-blur-sm z-0 cursor-pointer touch-manipulation animate-backdrop-fade"
        onClick={handleBackdropClick}
        onTouchEnd={handleBackdropClick}
      />

      {/* Slide-in Drawer Container on the RIGHT */}
      <div
        className="relative w-[85vw] max-w-[340px] h-full flex flex-col z-10 select-none shadow-e4 ml-auto bg-surface border-l border-line animate-drawer-slide-in"
      >
        {/* Drawer Header with Safe-Area Clearance */}
        <div className="pt-[max(env(safe-area-inset-top),16px)] px-4 pb-3 border-b border-line flex items-center justify-between shrink-0 bg-canvas/80">
          <BrandLogo size="sm" clickable={false} badgeText="MENU" />
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-muted hover:text-strong hover:bg-accent/10 transition-all touch-manipulation cursor-pointer border border-line"
            title="Close Menu"
          >
            <X className="w-5 h-5 text-accent" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 pt-4 pb-12 space-y-4 no-scrollbar">
          {/* Quick Primary Actions: Upload & Export */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                if (fileInputRef.current) {
                  fileInputRef.current.click();
                } else {
                  onTriggerUpload();
                  onClose();
                }
              }}
              className="min-h-11 flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-sunken border border-line text-accent hover:border-accent/40 font-semibold text-xs active:scale-95 transition-all touch-manipulation cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Upload Photo</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onOpenExport();
                onClose();
              }}
              className="min-h-11 flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-accent hover:bg-accent-lo text-oncolor font-bold text-xs shadow-e2 active:scale-95 transition-all touch-manipulation cursor-pointer"
            >
              <Download className="w-4 h-4 stroke-[2.5]" />
              <span>Export</span>
            </button>
          </div>

          {/* Current Loaded File Readout */}
          {currentImageName && (
            <div className="p-3 rounded-2xl bg-sunken border border-line flex items-center justify-between">
              <span className="text-2xs font-mono tracking-wider text-muted uppercase font-semibold">
                Active Image
              </span>
              <span className="text-xs font-semibold text-strong truncate max-w-[180px]">
                {currentImageName}
              </span>
            </div>
          )}

          {/* Studio Tools: Undo, Redo, Compare */}
          <div className="p-3 rounded-2xl bg-sunken border border-line space-y-2">
            <span className="text-2xs font-mono tracking-wider text-accent uppercase font-semibold">
              Studio Tools
            </span>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={onUndo}
                disabled={!canUndo}
                className={`min-h-12 flex flex-col items-center justify-center py-2 px-1 rounded-xl border transition-all touch-manipulation ${ canUndo
                    ? 'bg-surface border-line text-strong hover:bg-accent/10 cursor-pointer active:scale-95'
                    : 'bg-transparent border-transparent text-faint cursor-not-allowed'
                }`}
              >
                <Undo2 className="w-4 h-4 mb-0.5 text-accent" />
                <span className="text-2xs">Undo</span>
              </button>

              <button
                type="button"
                onClick={onRedo}
                disabled={!canRedo}
                className={`min-h-12 flex flex-col items-center justify-center py-2 px-1 rounded-xl border transition-all touch-manipulation ${ canRedo
                    ? 'bg-surface border-line text-strong hover:bg-accent/10 cursor-pointer active:scale-95'
                    : 'bg-transparent border-transparent text-faint cursor-not-allowed'
                }`}
              >
                <Redo2 className="w-4 h-4 mb-0.5 text-accent" />
                <span className="text-2xs">Redo</span>
              </button>

              <button
                type="button"
                onClick={onToggleCompare}
                className={`min-h-12 flex flex-col items-center justify-center py-2 px-1 rounded-xl border transition-all touch-manipulation cursor-pointer active:scale-95 ${ showCompare
                    ? 'bg-accent/20 border-accent/50 text-accent'
                    : 'bg-surface border-line text-muted'
                }`}
              >
                <SplitSquareVertical className="w-4 h-4 mb-0.5 text-accent" />
                <span className="text-2xs">Compare</span>
              </button>
            </div>
          </div>

          {/* Print & Reset Utilities */}
          <div className="space-y-2 pt-2 border-t border-line">
            <button
              type="button"
              onClick={() => {
                onOpenPrint();
                onClose();
              }}
              className="w-full min-h-11 p-2 rounded-xl bg-sunken hover:bg-accent/10 border border-line text-strong text-xs flex items-center gap-2 transition-all touch-manipulation cursor-pointer active:scale-[0.98]"
            >
              <Printer className="w-4 h-4 text-accent" />
              <span>Print Scale Reference Sheet</span>
            </button>

            {onOpenPermissions && (
              <button
                type="button"
                onClick={() => {
                  onOpenPermissions();
                  onClose();
                }}
                className="w-full min-h-11 p-2 rounded-xl bg-sunken hover:bg-accent/10 border border-line text-strong text-xs flex items-center gap-2 transition-all touch-manipulation cursor-pointer active:scale-[0.98]"
              >
                <ShieldCheck className="w-4 h-4 text-accent" />
                <span>Storage & Media Permissions</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onResetAll();
                onClose();
              }}
              className="w-full min-h-11 p-2 rounded-xl bg-sunken hover:bg-danger/10 border border-line hover:border-danger/40 text-muted hover:text-danger text-xs flex items-center gap-2 transition-all touch-manipulation cursor-pointer active:scale-[0.98]"
            >
              <RotateCcw className="w-4 h-4 text-danger" />
              <span>Reset All Studio Settings</span>
            </button>
          </div>
        </div>

        {/* Drawer Footer with Safe-Area Clearance */}
        <div className="pb-[max(calc(env(safe-area-inset-bottom)+16px),30px)] pt-3 px-4 border-t border-line bg-canvas/90 text-center shrink-0">
          <span className="text-2xs font-mono tracking-widest text-muted uppercase">
            Architectural Precision Studio
          </span>
        </div>
      </div>
    </div>
  );
}
