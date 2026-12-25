'use client';

import React, { useState, useRef, useEffect } from 'react';
import { GridConfig, PaperConfig, ExportMode } from '@/types/editor';
import { calculatePaperGridScale } from '@/lib/image/paper-calculator';
import {
  Printer,
  Ruler,
  FileText,
  Grid,
  Columns2,
  Layers,
  Bookmark,
  Check,
  AlertCircle,
} from 'lucide-react';
import { createExportCanvas, downloadPdf } from '@/lib/image/export';
import { PermissionDialog, checkStoragePermissionGranted } from './PermissionDialog';
import { Dialog } from './common/Dialog';
import { Capacitor } from '@capacitor/core';

interface PrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  processedCanvas: HTMLCanvasElement | null;
  rawImageCanvas?: HTMLCanvasElement | null;
  imageName?: string;
  grid: GridConfig;
  paper: PaperConfig;
}

export function PrintModal({
  isOpen,
  onClose,
  processedCanvas,
  rawImageCanvas,
  imageName = 'Drawing Reference',
  grid,
  paper,
}: PrintModalProps) {
  const printCanvasRef = useRef<HTMLCanvasElement>(null);
  const [printMode, setPrintMode] = useState<ExportMode>('standard');
  const [includeRulerMargins, setIncludeRulerMargins] = useState<boolean>(true);
  const [includeDrafterLegend, setIncludeDrafterLegend] = useState<boolean>(true);
  const [isPdfGenerating, setIsPdfGenerating] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPermissionDialogOpen, setIsPermissionDialogOpen] = useState<boolean>(false);
  // Android/iOS WebViews have no print dialog; the PDF is the print path there.
  const isNative = Capacitor.isNativePlatform();

  const scaleAnalysis = processedCanvas
    ? calculatePaperGridScale(
        processedCanvas.width,
        processedCanvas.height,
        grid.rows,
        grid.columns,
        paper,
        0,
        grid
      )
    : null;

  // Render high-res preview onto the modal canvas
  useEffect(() => {
    if (!isOpen || !processedCanvas || !printCanvasRef.current) return;
    setErrorMessage(null);

    const exportCanvas = createExportCanvas(
      processedCanvas,
      grid,
      {
        format: 'pdf',
        exportMode: printMode,
        includeGrid: true,
        includeLabels: grid.labelMode !== 'none',
        includeScaleWatermark: true,
        includeRulerMargins: includeRulerMargins,
        includeDrafterLegend: includeDrafterLegend,
        quality: 1.0,
        drafterTitle: imageName,
      },
      paper,
      'Print Master',
      rawImageCanvas
    );

    const canvas = printCanvasRef.current;
    canvas.width = exportCanvas.width;
    canvas.height = exportCanvas.height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(exportCanvas, 0, 0);
    }
  }, [isOpen, processedCanvas, rawImageCanvas, grid, paper, printMode, includeRulerMargins, includeDrafterLegend, imageName]);

  if (!isOpen || !processedCanvas || !scaleAnalysis) return null;

  const handleBrowserPrint = () => {
    window.print();
  };

  const executePdfDownload = async () => {
    setIsPdfGenerating(true);
    setErrorMessage(null);
    try {
      const exportCanvas = createExportCanvas(
        processedCanvas,
        grid,
        {
          format: 'pdf',
          exportMode: printMode,
          includeGrid: true,
          includeLabels: grid.labelMode !== 'none',
          includeScaleWatermark: true,
          includeRulerMargins: includeRulerMargins,
          includeDrafterLegend: includeDrafterLegend,
          quality: 1.0,
          drafterTitle: imageName,
        },
        paper,
        'Print Master',
        rawImageCanvas
      );

      await downloadPdf(exportCanvas, imageName, paper, grid, {
        format: 'pdf',
        exportMode: printMode,
        includeGrid: true,
        includeLabels: grid.labelMode !== 'none',
        includeScaleWatermark: true,
        includeRulerMargins: includeRulerMargins,
        includeDrafterLegend: includeDrafterLegend,
        quality: 1.0,
      });
    } catch (err: unknown) {
      console.error('Print PDF error:', err);
      const msg = err instanceof Error ? err.message : 'Could not generate printable PDF. Please check available memory.';
      setErrorMessage(msg);
    } finally {
      setIsPdfGenerating(false);
    }
  };

  const handlePrintPdfDownload = async () => {
    if (Capacitor.isNativePlatform()) {
      const granted = await checkStoragePermissionGranted();
      if (!granted) {
        setIsPermissionDialogOpen(true);
        return;
      }
    }
    await executePdfDownload();
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Print Physical Drawing Reference"
      subtitle="Calibrated to exact paper standards for home printers"
      icon={Printer}
      size="lg"
      printable
      footer={
        <div className="w-full flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4 text-xs text-muted">
            <div className="flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
              <span className="text-strong font-medium">
                {paper.preset} ({paper.orientation})
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Ruler className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
              <span className="text-strong font-medium">
                {scaleAnalysis.cellWidthMm.toFixed(1)} × {scaleAnalysis.cellHeightMm.toFixed(1)} mm per cell
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button
              onClick={onClose}
              className="px-3 py-2 rounded-md text-muted hover:text-strong hover:bg-raised font-medium text-xs transition-colors cursor-pointer"
            >
              Cancel
            </button>

            <button
              onClick={handlePrintPdfDownload}
              disabled={isPdfGenerating}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-md font-semibold text-xs transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                isNative
                  ? 'bg-accent hover:bg-accent-lo text-oncolor'
                  : 'border border-line bg-surface text-accent hover:bg-accent/10'
              }`}
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isPdfGenerating ? 'Generating PDF…' : 'Save Print PDF'}</span>
            </button>

            {!isNative && (
              <button
                onClick={handleBrowserPrint}
                className="flex items-center gap-2 px-4 py-2 rounded-md font-semibold text-xs transition-colors bg-accent hover:bg-accent-lo text-oncolor cursor-pointer"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                <span>Print Sheet Now</span>
              </button>
            )}
          </div>
        </div>
      }
    >
        {/* Print Setup Bar */}
        <div className="no-print p-3 bg-sunken border-b border-hairline space-y-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Print Mode Selector */}
            <div className="flex items-center gap-1.5 bg-surface p-1 rounded-xl border border-line">
              {[
                { id: 'standard' as ExportMode, label: 'Reference Sheet', icon: Layers },
                { id: 'blank_grid' as ExportMode, label: 'Blank Grid Sheet', icon: Grid },
                { id: 'side_by_side' as ExportMode, label: 'Side-by-Side Dual', icon: Columns2 },
              ].map((m) => {
                const active = printMode === m.id;
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    onClick={() => setPrintMode(m.id)}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${ active
                        ? 'bg-accent text-oncolor font-bold shadow-e1'
                        : 'text-muted hover:text-strong hover:bg-accent/10'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Verification Toggles */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIncludeRulerMargins((prev) => !prev)}
                className={`flex items-center gap-1 px-2 py-1 rounded-lg text-2xs border transition-colors ${ includeRulerMargins
                    ? 'bg-accent/15 border-accent/50 text-accent'
                    : 'bg-sunken border-line text-muted'
                }`}
              >
                <Ruler className="w-3 h-3" />
                <span>Ruler Margins</span>
                {includeRulerMargins && <Check className="w-3 h-3 ml-0.5" />}
              </button>

              <button
                type="button"
                onClick={() => setIncludeDrafterLegend((prev) => !prev)}
                className={`flex items-center gap-1 px-2 py-1 rounded-lg text-2xs border transition-colors ${ includeDrafterLegend
                    ? 'bg-accent/15 border-accent/50 text-accent'
                    : 'bg-sunken border-line text-muted'
                }`}
              >
                <Bookmark className="w-3 h-3" />
                <span>Drafter Legend</span>
                {includeDrafterLegend && <Check className="w-3 h-3 ml-0.5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Paper Preview Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col items-center justify-center bg-canvas">
          {/* Virtual Paper Sheet */}
          <div
            id="printable-virtual-sheet"
            style={{
              aspectRatio:
                paper.orientation === 'portrait' ? '210 / 297' : '297 / 210',
            }}
            className="w-full max-w-lg bg-white text-slate-900 rounded-lg p-3 sm:p-4 shadow-e4 flex flex-col justify-between border border-slate-300 overflow-hidden"
          >
            {/* Sheet Preview Canvas */}
            <div className="flex-1 w-full h-full flex items-center justify-center overflow-hidden">
              <canvas
                ref={printCanvasRef}
                className="max-h-full max-w-full object-contain shadow-e1"
              />
            </div>
          </div>

          {/* Inline Error Banner */}
          {errorMessage && (
            <div className="no-print p-3 rounded-xl bg-danger/10 border border-danger/40 text-danger flex items-start gap-2 animate-fade-in">
              <AlertCircle className="w-4 h-4 text-danger shrink-0 mt-0.5" />
              <div className="flex-1 text-xs leading-relaxed">
                <span className="font-semibold block">Print Generation Interrupted</span>
                <span>{errorMessage}</span>
              </div>
            </div>
          )}
        </div>

      {/* Storage & Media Permission Dialog */}
      <PermissionDialog
        isOpen={isPermissionDialogOpen}
        onClose={() => setIsPermissionDialogOpen(false)}
        onGranted={() => {
          setIsPermissionDialogOpen(false);
          executePdfDownload();
        }}
      />
    </Dialog>
  );
}
