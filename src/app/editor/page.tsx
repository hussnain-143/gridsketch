'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  GridConfig,
  AdjustmentConfig,
  DEFAULT_ADJUSTMENTS,
  FilterMode,
  TransformConfig,
  PaperConfig,
  EditorHistoryEntry,
} from '@/types/editor';
import {
  applyTransforms,
  createPreviewCanvas,
  processImageCanvas,
  sourceSize,
  type ImageSource,
} from '@/lib/image/pipeline';
import { debounce } from '@/lib/utils/performance';
import { useIsDesktop } from '@/hooks/useMediaQuery';
import { StudioHeader, LayoutMode } from '@/components/editor/StudioHeader';
import { StudioCanvas } from '@/components/editor/StudioCanvas';
import { BentoWorkbench } from '@/components/editor/bento/BentoWorkbench';
import { BentoGridDashboard } from '@/components/editor/bento/BentoGridDashboard';
import { MobileMenuDrawer } from '@/components/editor/MobileMenuDrawer';
import { MobileEditDrawer, MobileEditTab } from '@/components/editor/MobileEditDrawer';
import { ExportModal } from '@/components/editor/ExportModal';
import { PrintModal } from '@/components/editor/PrintModal';
import { PermissionDialog } from '@/components/editor/PermissionDialog';
import { Toast } from '@/components/editor/common/Toast';

const DEFAULT_GRID: GridConfig = {
  rows: 8,
  columns: 8,
  color: '#ffffff',
  opacity: 0.75,
  thickness: 2,
  labelMode: 'alphanumeric',
  labelColor: '#ffffff',
  labelSize: 14,
  showCenterLines: true,
  showDiagonals: false,
  showFullDiagonals: false,
  subdivisions: 1,
  lockAspectRatio: true,
};

const DEFAULT_MODE: FilterMode = 'grayscale';

const DEFAULT_TRANSFORM: TransformConfig = {
  rotation: 0,
  flipH: false,
  flipV: false,
  crop: null,
  aspectRatio: 'original',
};

const DEFAULT_PAPER: PaperConfig = {
  preset: 'A4',
  orientation: 'portrait',
  customWidthMm: 210,
  customHeightMm: 297,
  fitMode: 'cover',
  fitCustomWidth: 400,
  fitCustomHeight: 300,
  fitCustomUnit: 'px',
  fitLockAspect: false,
  fitAlignment: 'center',
  canvasBackground: '#0b0f14',
  gridTarget: 'paper',
};

/** Longest side kept for the stored source. Phones get less: a 16 MP source is heavy to hold and to filter. */
const SOURCE_MAX_DESKTOP = 4096;
const SOURCE_MAX_MOBILE = 3072;

/** Most history entries kept. */
const HISTORY_LIMIT = 60;

type ToastState = { message: string; type: 'success' | 'error' | 'info' } | null;
type HistoryState = { entries: EditorHistoryEntry[]; index: number };

/**
 * Longest side for the live preview. Filtering happens on this, then the
 * result is scaled to fit the screen anyway — so anything past the display's
 * own pixel budget is wasted work.
 */
function computePreviewMax(isDesktop: boolean): number {
  if (typeof window === 'undefined') return 1600;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const screenPx = Math.ceil(Math.max(window.innerWidth, window.innerHeight) * dpr);
  const cap = isDesktop ? 2048 : 1600;
  return Math.max(1024, Math.min(cap, screenPx));
}

function snapshot(
  grid: GridConfig,
  mode: FilterMode,
  adjustments: AdjustmentConfig,
  transform: TransformConfig,
  paper: PaperConfig
): EditorHistoryEntry {
  return {
    grid: { ...grid },
    adjustments: { ...adjustments },
    mode,
    transform: { ...transform, crop: transform.crop ? { ...transform.crop } : null },
    paper: { ...paper },
  };
}

function sameEntry(a: EditorHistoryEntry | undefined, b: EditorHistoryEntry): boolean {
  return !!a && JSON.stringify(a) === JSON.stringify(b);
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export default function EditorPage() {
  const isDesktop = useIsDesktop();

  // Image state
  const [imageName, setImageName] = useState<string>('');
  const [loadedImage, setLoadedImage] = useState<ImageSource | null>(null);

  // Editor settings
  const [grid, setGrid] = useState<GridConfig>(DEFAULT_GRID);
  const [mode, setMode] = useState<FilterMode>(DEFAULT_MODE);
  const [adjustments, setAdjustments] = useState<AdjustmentConfig>(DEFAULT_ADJUSTMENTS);
  const [transform, setTransform] = useState<TransformConfig>(DEFAULT_TRANSFORM);
  const [paper, setPaper] = useState<PaperConfig>(DEFAULT_PAPER);

  // Desktop layout ('bento' dashboard, 'split' sidebar + canvas, 'focus' canvas only)
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('bento');

  // UI state
  const [showCompare, setShowCompare] = useState<boolean>(false);
  const [mobileMenuDrawerOpen, setMobileMenuDrawerOpen] = useState<boolean>(false);
  const [mobileEditDrawerOpen, setMobileEditDrawerOpen] = useState<boolean>(false);
  const [mobileEditTab, setMobileEditTab] = useState<MobileEditTab>('grid');
  const [isExportOpen, setIsExportOpen] = useState<boolean>(false);
  const [isPrintOpen, setIsPrintOpen] = useState<boolean>(false);
  const [isPermissionDialogOpen, setIsPermissionDialogOpen] = useState<boolean>(false);
  const [showPage, setShowPage] = useState<boolean>(true);
  const [isMovingImage, setIsMovingImage] = useState<boolean>(false);

  // Toast
  const [toast, setToast] = useState<ToastState>(null);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info') => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToast({ message, type });
    toastTimeoutRef.current = setTimeout(() => setToast(null), 3200);
  }, []);
  useEffect(() => () => { if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current); }, []);

  // Move mode repositions the photo on the page, so it is meaningless without one.
  const handleToggleMoveImage = useCallback(() => {
    setIsMovingImage((prev) => (!prev && !loadedImage ? false : !prev));
  }, [loadedImage]);

  // ── Source & preview pipeline ──────────────────────────────────────────
  // Full-resolution transformed source: what export renders from.
  const sourceCanvas = useMemo(() => {
    if (!loadedImage) return null;
    try {
      return applyTransforms(loadedImage, transform);
    } catch (err) {
      console.error('Error applying geometric transform:', err);
      return null;
    }
  }, [loadedImage, transform]);

  // Rotated-but-uncropped dimensions; crop rectangles are normalised to these.
  const baseDims = useMemo(() => {
    if (!loadedImage) return { width: 0, height: 0 };
    const { width, height } = sourceSize(loadedImage);
    const turned = transform.rotation === 90 || transform.rotation === 270;
    return turned ? { width: height, height: width } : { width, height };
  }, [loadedImage, transform.rotation]);

  const previewMax = useMemo(() => computePreviewMax(isDesktop), [isDesktop]);

  // Downscaled source the live filters run on.
  const previewSource = useMemo(
    () => (sourceCanvas ? createPreviewCanvas(sourceCanvas, previewMax) : null),
    [sourceCanvas, previewMax]
  );

  const [renderedCanvas, setRenderedCanvas] = useState<HTMLCanvasElement | null>(null);
  const [isRendering, setIsRendering] = useState<boolean>(false);
  // Nothing loaded → nothing shown, whatever the last render produced.
  const processedCanvas = previewSource ? renderedCanvas : null;
  const isProcessing = !!previewSource && isRendering;

  useEffect(() => {
    if (!previewSource) return;
    let cancelled = false;
    let raf1 = 0;
    let raf2 = 0;
    // Frame 1 flips the indicator on, frame 2 runs the (synchronous) filter,
    // so the indicator is actually painted before the thread blocks.
    raf1 = requestAnimationFrame(() => {
      if (cancelled) return;
      setIsRendering(true);
      raf2 = requestAnimationFrame(() => {
        if (cancelled) return;
        try {
          const out = processImageCanvas(previewSource, mode, adjustments);
          if (!cancelled) setRenderedCanvas(out);
        } catch (err) {
          console.error('Error in pixel processing pipeline:', err);
        } finally {
          if (!cancelled) setIsRendering(false);
        }
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [previewSource, mode, adjustments]);

  // Full-resolution render for export/print, built when a modal opens. The
  // preview is reused when the source was small enough not to be downscaled.
  const [exportCanvas, setExportCanvas] = useState<HTMLCanvasElement | null>(null);
  const exportJobRef = useRef(0);
  const prepareExportCanvas = useCallback(() => {
    const job = ++exportJobRef.current;
    if (!sourceCanvas) {
      setExportCanvas(null);
      return;
    }
    if (previewSource === sourceCanvas && processedCanvas) {
      setExportCanvas(processedCanvas);
      return;
    }
    setExportCanvas(null);
    showToast('Preparing full-resolution render…', 'info');
    requestAnimationFrame(() => {
      if (job !== exportJobRef.current) return;
      try {
        setExportCanvas(processImageCanvas(sourceCanvas, mode, adjustments));
      } catch (err) {
        console.error('Full-resolution render failed:', err);
        setExportCanvas(processedCanvas);
        showToast('Full-resolution render failed — using preview quality.', 'error');
      }
    });
  }, [sourceCanvas, previewSource, processedCanvas, mode, adjustments, showToast]);
  const releaseExportCanvas = useCallback(() => {
    exportJobRef.current++;
    setExportCanvas(null);
  }, []);

  const imageWidth = sourceCanvas?.width ?? 0;
  const imageHeight = sourceCanvas?.height ?? 0;

  // ── History ────────────────────────────────────────────────────────────
  // Snapshot-based: entry 0 is the initial state, `index` is the entry the
  // studio currently shows. A commit is requested by handlers and performed in
  // an effect, after React has applied the state it is meant to capture.
  const [history, setHistory] = useState<HistoryState>(() => ({
    entries: [snapshot(DEFAULT_GRID, DEFAULT_MODE, DEFAULT_ADJUSTMENTS, DEFAULT_TRANSFORM, DEFAULT_PAPER)],
    index: 0,
  }));
  const [commitTick, setCommitTick] = useState(0);
  const requestCommit = useCallback(() => setCommitTick((t) => t + 1), []);
  const requestCommitDebounced = useMemo(() => debounce(requestCommit, 350), [requestCommit]);
  useEffect(() => () => requestCommitDebounced.cancel(), [requestCommitDebounced]);

  // Performed during render (React's adjust-state-on-change pattern): by the
  // time the tick has changed, this render already holds the state the
  // handler changed, so the snapshot is exactly what the user sees.
  const [committedTick, setCommittedTick] = useState(0);
  if (commitTick !== committedTick) {
    setCommittedTick(commitTick);
    const entry = snapshot(grid, mode, adjustments, transform, paper);
    setHistory((h) => {
      const kept = h.entries.slice(0, h.index + 1);
      if (sameEntry(kept[kept.length - 1], entry)) return h;
      const entries = [...kept, entry].slice(-HISTORY_LIMIT);
      return { entries, index: entries.length - 1 };
    });
  }

  const applyEntry = useCallback((entry: EditorHistoryEntry) => {
    setGrid(entry.grid);
    setMode(entry.mode);
    setAdjustments(entry.adjustments);
    setTransform(entry.transform);
    setPaper(entry.paper);
  }, []);

  const handleUndo = useCallback(() => {
    if (history.index <= 0) return;
    requestCommitDebounced.cancel();
    applyEntry(history.entries[history.index - 1]);
    setHistory((h) => ({ ...h, index: h.index - 1 }));
  }, [history, applyEntry, requestCommitDebounced]);

  const handleRedo = useCallback(() => {
    if (history.index >= history.entries.length - 1) return;
    requestCommitDebounced.cancel();
    applyEntry(history.entries[history.index + 1]);
    setHistory((h) => ({ ...h, index: h.index + 1 }));
  }, [history, applyEntry, requestCommitDebounced]);

  const canUndo = history.index > 0;
  const canRedo = history.index < history.entries.length - 1;

  // ── Change handlers (shared by every layout) ───────────────────────────
  const handleGridChange = useCallback((updates: Partial<GridConfig>) => {
    setGrid((prev) => ({ ...prev, ...updates }));
    requestCommitDebounced();
  }, [requestCommitDebounced]);

  const handlePaperChange = useCallback((updates: Partial<PaperConfig>) => {
    setPaper((prev) => ({ ...prev, ...updates }));
    requestCommitDebounced();
  }, [requestCommitDebounced]);

  const handleModeChange = useCallback((next: FilterMode) => {
    setMode(next);
    requestCommit();
  }, [requestCommit]);

  const handleAdjustmentsChange = useCallback((patch: Partial<AdjustmentConfig>) => {
    setAdjustments((prev) => ({ ...prev, ...patch }));
    requestCommitDebounced();
  }, [requestCommitDebounced]);

  const handleTransformChange = useCallback((updates: Partial<TransformConfig>) => {
    setTransform((prev) => ({ ...prev, ...updates }));
    requestCommitDebounced();
  }, [requestCommitDebounced]);

  const handleToggleCompare = useCallback(() => setShowCompare((p) => !p), []);
  const handleToggleShowPage = useCallback(() => setShowPage((p) => !p), []);
  const openExport = useCallback(() => {
    prepareExportCanvas();
    setIsExportOpen(true);
  }, [prepareExportCanvas]);
  const openPrint = useCallback(() => {
    prepareExportCanvas();
    setIsPrintOpen(true);
  }, [prepareExportCanvas]);
  const closeExport = useCallback(() => {
    setIsExportOpen(false);
    releaseExportCanvas();
  }, [releaseExportCanvas]);
  const closePrint = useCallback(() => {
    setIsPrintOpen(false);
    releaseExportCanvas();
  }, [releaseExportCanvas]);
  const triggerUpload = useCallback(() => {
    const input = document.getElementById('studio-file-input') as HTMLInputElement | null;
    input?.click();
  }, []);

  // Keyboard undo/redo — not while typing in a field, where Ctrl+Z means the field's own undo.
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || isTypingTarget(e.target)) return;
      const key = e.key.toLowerCase();
      if (key === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if (key === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleUndo, handleRedo]);

  // Android hardware back: registered once, reads the latest UI state via a ref.
  const backState = { isExportOpen, isPrintOpen, isPermissionDialogOpen, mobileMenuDrawerOpen, mobileEditDrawerOpen, isMovingImage, layoutMode, closeExport, closePrint };
  const backStateRef = useRef(backState);
  useEffect(() => {
    backStateRef.current = backState;
  });
  useEffect(() => {
    let disposed = false;
    let remove: (() => void) | null = null;

    (async () => {
      try {
        const { App } = await import('@capacitor/app');
        const listener = await App.addListener('backButton', () => {
          const s = backStateRef.current;
          if (s.isPermissionDialogOpen) setIsPermissionDialogOpen(false);
          else if (s.isExportOpen) s.closeExport();
          else if (s.isPrintOpen) s.closePrint();
          else if (s.mobileMenuDrawerOpen) setMobileMenuDrawerOpen(false);
          else if (s.isMovingImage) setIsMovingImage(false);
          else if (s.mobileEditDrawerOpen) setMobileEditDrawerOpen(false);
          else if (s.layoutMode !== 'bento') setLayoutMode('bento');
          else App.exitApp();
        });
        if (disposed) {
          listener.remove();
        } else {
          remove = () => listener.remove();
        }
      } catch {
        // Web: no hardware back button
      }
    })();

    return () => {
      disposed = true;
      remove?.();
    };
  }, []);

  // ── Loading images ─────────────────────────────────────────────────────
  const installImage = useCallback((img: ImageSource, name: string, label: string) => {
    setLoadedImage(img);
    setImageName(name);
    setTransform(DEFAULT_TRANSFORM);
    setIsMovingImage(false);
    requestCommit();
    showToast(label, 'success');
  }, [requestCommit, showToast]);

  // Decodes through an object URL rather than a base64 data URL: no 33%
  // string bloat held in memory, and no FileReader round-trip. Oversized
  // photos are reduced on a canvas and that canvas becomes the source —
  // re-encoding it to PNG just to decode it again cost seconds on phones.
  const handleUploadImage = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (PNG, JPG, WebP).', 'error');
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    const baseName = file.name.replace(/\.[^/.]+$/, '');
    img.onerror = () => {
      URL.revokeObjectURL(url);
      showToast('Failed to decode image data.', 'error');
    };
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = isDesktop ? SOURCE_MAX_DESKTOP : SOURCE_MAX_MOBILE;
      const longest = Math.max(img.naturalWidth, img.naturalHeight);
      if (longest > maxDim) {
        const ratio = maxDim / longest;
        const scaled = document.createElement('canvas');
        scaled.width = Math.max(1, Math.round(img.naturalWidth * ratio));
        scaled.height = Math.max(1, Math.round(img.naturalHeight * ratio));
        const ctx = scaled.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, scaled.width, scaled.height);
          installImage(scaled, baseName, `Loaded ${file.name} (resized to ${scaled.width}×${scaled.height})`);
          return;
        }
      }
      installImage(img, baseName, `Loaded ${file.name}`);
    };
    img.src = url;
  }, [isDesktop, installImage, showToast]);

  // Image handed over from a landing/splash page via session storage
  useEffect(() => {
    try {
      const storedUpload = sessionStorage.getItem('gridsketch_custom_upload');
      const storedName = sessionStorage.getItem('gridsketch_custom_name');
      if (!storedUpload) return;
      const img = new Image();
      img.onload = () => {
        setLoadedImage(img);
        setImageName(storedName || 'Uploaded Reference');
        sessionStorage.removeItem('gridsketch_custom_upload');
        sessionStorage.removeItem('gridsketch_custom_name');
      };
      img.src = storedUpload;
    } catch (e) {
      console.warn('Session storage check skipped:', e);
    }
  }, []);

  const handleResetAll = useCallback(() => {
    setGrid(DEFAULT_GRID);
    setMode(DEFAULT_MODE);
    setAdjustments(DEFAULT_ADJUSTMENTS);
    setTransform(DEFAULT_TRANSFORM);
    setPaper(DEFAULT_PAPER);
    setIsMovingImage(false);
    requestCommit();
    showToast('Studio settings reset to defaults', 'info');
  }, [requestCommit, showToast]);

  const currentFilterTitle =
    mode === 'original' ? 'Original Photo'
    : mode === 'grayscale' ? 'Grayscale'
    : mode === 'charcoal' ? 'Master Charcoal'
    : mode === 'graphite' ? 'Fine Graphite'
    : mode === 'ink' ? 'Pen & Ink'
    : 'Chiaroscuro';

  const canvasProps = {
    processedCanvas,
    rawImageCanvas: sourceCanvas,
    sourceWidth: imageWidth,
    sourceHeight: imageHeight,
    grid,
    showCompare,
    isProcessing,
    paper,
    showPage,
    onToggleShowPage: handleToggleShowPage,
    isMovingImage,
    onToggleMoveImage: handleToggleMoveImage,
    onPaperChange: handlePaperChange,
    onUploadImage: handleUploadImage,
    onTriggerUpload: triggerUpload,
  };

  const controlProps = {
    grid,
    onGridChange: handleGridChange,
    paper,
    onPaperChange: handlePaperChange,
    mode,
    onModeChange: handleModeChange,
    adjustments,
    onAdjustmentsChange: handleAdjustmentsChange,
    transform,
    onTransformChange: handleTransformChange,
    imageWidth: imageWidth || 800,
    imageHeight: imageHeight || 800,
    baseWidth: baseDims.width || undefined,
    baseHeight: baseDims.height || undefined,
    isMovingImage,
    onToggleMoveImage: handleToggleMoveImage,
  };

  return (
    <div className="flex flex-col h-[100dvh] w-screen overflow-hidden bg-canvas text-strong">
      <StudioHeader
        imageName={imageName}
        imageWidth={imageWidth}
        imageHeight={imageHeight}
        onUploadImage={handleUploadImage}
        onResetAll={handleResetAll}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={handleUndo}
        onRedo={handleRedo}
        showCompare={showCompare}
        onToggleCompare={handleToggleCompare}
        onOpenPrint={openPrint}
        onOpenExport={openExport}
        layoutMode={layoutMode}
        onSelectLayout={setLayoutMode}
        onOpenMobileDrawer={() => setMobileMenuDrawerOpen(true)}
      />

      {toast && <Toast message={toast.message} type={toast.type} />}

      {!isDesktop ? (
        /* Phone: canvas on top, editing sheet in-flow beneath it. Exactly one
           layout tree is mounted — the previous CSS show/hide of both trees
           rendered every canvas and card twice. */
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden no-print">
          <div className="flex-1 min-h-0 w-full relative overflow-hidden">
            <StudioCanvas {...canvasProps} />
          </div>

          <MobileEditDrawer
            {...controlProps}
            isOpen={mobileEditDrawerOpen}
            onToggleOpen={() => setMobileEditDrawerOpen((prev) => !prev)}
            activeTab={mobileEditTab}
            onSelectTab={(tab) => {
              setMobileEditTab(tab);
              setMobileEditDrawerOpen(true);
            }}
            canUndo={canUndo}
            canRedo={canRedo}
            onUndo={handleUndo}
            onRedo={handleRedo}
          />
        </div>
      ) : (
        <div className="flex flex-1 min-h-0 overflow-hidden relative no-print">
          {layoutMode === 'bento' ? (
            <BentoGridDashboard
              {...controlProps}
              processedCanvas={processedCanvas}
              rawImageCanvas={sourceCanvas}
              sourceWidth={imageWidth}
              sourceHeight={imageHeight}
              imageName={imageName}
              showCompare={showCompare}
              onToggleCompare={handleToggleCompare}
              isProcessing={isProcessing}
              showPage={showPage}
              onToggleShowPage={handleToggleShowPage}
              onOpenPrint={openPrint}
              onOpenExport={openExport}
              onExpandFocus={() => setLayoutMode('focus')}
              onUploadImage={handleUploadImage}
              onTriggerUpload={triggerUpload}
            />
          ) : (
            <div className="flex-1 flex overflow-hidden relative">
              {layoutMode === 'split' && (
                <aside className="no-print flex flex-col bg-surface border-r border-hairline z-40 shrink-0 w-96 lg:w-[440px]">
                  <BentoWorkbench
                    {...controlProps}
                    onCloseMobileDrawer={() => setLayoutMode('bento')}
                    onOpenPrint={openPrint}
                    onOpenExport={openExport}
                    showCompare={showCompare}
                    onToggleCompare={handleToggleCompare}
                  />
                </aside>
              )}

              <main className="flex-1 h-full relative overflow-hidden flex flex-col">
                <StudioCanvas {...canvasProps} />
              </main>
            </div>
          )}
        </div>
      )}

      <MobileMenuDrawer
        isOpen={mobileMenuDrawerOpen}
        onClose={() => setMobileMenuDrawerOpen(false)}
        onUploadImage={handleUploadImage}
        onTriggerUpload={triggerUpload}
        currentImageName={imageName}
        onResetAll={handleResetAll}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onOpenPrint={openPrint}
        onOpenExport={openExport}
        showCompare={showCompare}
        onToggleCompare={handleToggleCompare}
        onOpenPermissions={() => setIsPermissionDialogOpen(true)}
      />

      <ExportModal
        isOpen={isExportOpen}
        onClose={closeExport}
        processedCanvas={exportCanvas}
        rawImageCanvas={sourceCanvas}
        imageName={imageName}
        grid={grid}
        paper={paper}
        currentFilterName={currentFilterTitle}
      />

      <PrintModal
        isOpen={isPrintOpen}
        onClose={closePrint}
        processedCanvas={exportCanvas}
        rawImageCanvas={sourceCanvas}
        imageName={imageName}
        grid={grid}
        paper={paper}
      />

      <PermissionDialog
        isOpen={isPermissionDialogOpen}
        onClose={() => setIsPermissionDialogOpen(false)}
        onGranted={() => {
          setIsPermissionDialogOpen(false);
          showToast('Storage permission granted', 'success');
        }}
      />
    </div>
  );
}
