'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import {
  Minus,
  Plus,
  Eye,
  FileText,
  Move,
  Ruler,
  Upload,
} from 'lucide-react';
import { GridConfig, PaperConfig } from '@/types/editor';
import { drawGridOverlay, drawGridOverlayOnRect, drawPhysicalRulerMargins } from '@/lib/image/grid-renderer';
import { calculatePageFraming, calculatePaperGridScale } from '@/lib/image/paper-calculator';
import { throttleRaf } from '@/lib/utils/performance';

/**
 * The grid layer is vector, so it never needs more pixels than the screen
 * can show. Capping it keeps a 4K page from allocating a 64 MB canvas just
 * to hold some lines.
 */
const GRID_LAYER_MAX_PX = 2048;

interface StudioCanvasProps {
  /** Live preview pixels — may be downscaled from the source for speed. */
  processedCanvas: HTMLCanvasElement | null;
  rawImageCanvas: HTMLCanvasElement | null;
  /**
   * Full-resolution source dimensions. Page framing, grid pitch and export
   * are all computed against these so the preview matches the file the user
   * saves even when the preview pixels are smaller.
   */
  sourceWidth?: number;
  sourceHeight?: number;
  grid: GridConfig;
  showCompare: boolean;
  isProcessing: boolean;
  paper?: PaperConfig;
  showPage?: boolean;
  onToggleShowPage?: () => void;
  isMovingImage?: boolean;
  onToggleMoveImage?: () => void;
  onPaperChange?: (updates: Partial<PaperConfig>) => void;
  onUploadImage?: (file: File) => void;
  onTriggerUpload?: () => void;
}

export function StudioCanvas({
  processedCanvas,
  rawImageCanvas,
  sourceWidth,
  sourceHeight,
  grid,
  showCompare,
  isProcessing,
  paper,
  showPage = true,
  isMovingImage,
  onToggleMoveImage,
  onPaperChange,
  onUploadImage,
  onTriggerUpload,
}: StudioCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mainCanvasRef = useRef<HTMLCanvasElement>(null);
  const gridCanvasRef = useRef<HTMLCanvasElement>(null);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);

  // Full-res dimensions everything geometric is measured in
  const fullW = sourceWidth && sourceWidth > 0 ? sourceWidth : processedCanvas?.width ?? 0;
  const fullH = sourceHeight && sourceHeight > 0 ? sourceHeight : processedCanvas?.height ?? 0;

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && onUploadImage) {
      onUploadImage(file);
      e.target.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/') && onUploadImage) {
      onUploadImage(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => setIsDragOver(false);

  const [internalMoveImage, setInternalMoveImage] = useState<boolean>(false);
  const [isDraggingImage, setIsDraggingImage] = useState<boolean>(false);
  const activeMovingImage = isMovingImage ?? internalMoveImage;
  const handleToggleMove = () => {
    if (onToggleMoveImage) {
      onToggleMoveImage();
    } else {
      setInternalMoveImage((prev) => !prev);
    }
  };

  const isDraggingImageRef = useRef<boolean>(false);
  const dragImageStartRef = useRef<{ clientX: number; clientY: number; initX: number; initY: number }>({
    clientX: 0,
    clientY: 0,
    initX: 0,
    initY: 0,
  });

  // ── Page frame and image positioning (in full-res units) ────────────
  const pageDims = useMemo(() => {
    const fallback = {
      pageW: 0,
      pageH: 0,
      showPageFrame: false,
      imgDisplayW: 0,
      imgDisplayH: 0,
      imgOffsetX: 0,
      imgOffsetY: 0,
      maxPanX: 0,
      maxPanY: 0,
      zoom: 1,
      fitMode: 'cover' as const,
      backgroundColor: 'transparent',
    };
    if (!processedCanvas || fullW <= 0 || fullH <= 0) return fallback;

    const showPageFrame = !!(showPage && paper);
    if (!showPageFrame) {
      return {
        ...fallback,
        pageW: fullW,
        pageH: fullH,
        imgDisplayW: fullW,
        imgDisplayH: fullH,
      };
    }

    const framing = calculatePageFraming(fullW, fullH, paper!);
    return { ...framing, showPageFrame: true };
  }, [processedCanvas, fullW, fullH, showPage, paper]);

  // Viewport transformation: scale and translation offsets
  const [scale, setScale] = useState<number>(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [spacePressed, setSpacePressed] = useState<boolean>(false);

  // Latest viewport for the native (non-passive) wheel listener
  const scaleRef = useRef(scale);
  const offsetRef = useRef(offset);
  useEffect(() => {
    scaleRef.current = scale;
    offsetRef.current = offset;
  }, [scale, offset]);

  // Before/After split position (0 to 1)
  const [splitPos, setSplitPos] = useState<number>(0.5);
  const [isDraggingSplit, setIsDraggingSplit] = useState<boolean>(false);
  const [holdOriginal, setHoldOriginal] = useState<boolean>(false);

  // Fit page to the viewport. The sheet UI on phones is in-flow now, so the
  // container is already the visible area; only the floating HUD needs room.
  const handleFitToScreen = useCallback(() => {
    if (!containerRef.current || !processedCanvas) return;
    const isMobile = window.innerWidth < 768;
    const padTop = isMobile ? 16 : 32;
    const padBottom = isMobile ? 68 : 60;
    const padHoriz = isMobile ? 20 : 48;

    const availW = Math.max(80, containerRef.current.clientWidth - padHoriz);
    const availH = Math.max(80, containerRef.current.clientHeight - (padTop + padBottom));

    const targetW = pageDims.pageW > 0 ? pageDims.pageW : fullW;
    const targetH = pageDims.pageH > 0 ? pageDims.pageH : fullH;

    const newScale = Math.min(availW / targetW, availH / targetH);
    setScale(newScale);
    setOffset({
      x: (containerRef.current.clientWidth - targetW * newScale) / 2,
      y: padTop + (availH - targetH * newScale) / 2,
    });
  }, [processedCanvas, pageDims, fullW, fullH]);

  // Set 100% 1:1 pixel scale
  const handle100Percent = useCallback(() => {
    if (!containerRef.current || !processedCanvas) return;
    const targetW = pageDims.pageW > 0 ? pageDims.pageW : fullW;
    const targetH = pageDims.pageH > 0 ? pageDims.pageH : fullH;
    setScale(1.0);
    setOffset({
      x: (containerRef.current.clientWidth - targetW) / 2,
      y: (containerRef.current.clientHeight - targetH) / 2,
    });
  }, [processedCanvas, pageDims, fullW, fullH]);

  // Refit on initial load, new image dimensions, or paper layout changes — but
  // not on every edit, which would yank the viewport out from under the user.
  const hasFittedRef = useRef<boolean>(false);
  const prevPaperLayoutRef = useRef<string>('');
  const prevImageDimRef = useRef<string>('');

  useEffect(() => {
    if (!processedCanvas) {
      hasFittedRef.current = false;
      prevImageDimRef.current = '';
      return;
    }

    const currentDim = `${fullW}x${fullH}`;
    const currentPaper = `${paper?.preset || 'none'}-${paper?.orientation || 'portrait'}-${showPage}`;

    const isInitial = !hasFittedRef.current;
    const isNewImageDim = prevImageDimRef.current !== '' && prevImageDimRef.current !== currentDim;
    const isPaperLayoutChange = prevPaperLayoutRef.current !== '' && prevPaperLayoutRef.current !== currentPaper;

    if (isInitial || isNewImageDim || isPaperLayoutChange) {
      handleFitToScreen();
      hasFittedRef.current = true;
      prevImageDimRef.current = currentDim;
      prevPaperLayoutRef.current = currentPaper;
    }
  }, [processedCanvas, fullW, fullH, paper?.preset, paper?.orientation, showPage, handleFitToScreen]);

  // Refit when the viewport itself changes size: the phone sheet opening,
  // rotation, the on-screen keyboard, a desktop layout switch.
  const fitRef = useRef(handleFitToScreen);
  useEffect(() => {
    fitRef.current = handleFitToScreen;
  }, [handleFitToScreen]);
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let last = { w: el.clientWidth, h: el.clientHeight };
    let raf = 0;
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (Math.abs(w - last.w) < 2 && Math.abs(h - last.h) < 2) return;
      last = { w, h };
      if (!hasFittedRef.current) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => fitRef.current());
    });
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  // Keyboard shortcut listener (Space for Pan tool)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !spacePressed && e.target === document.body) {
        e.preventDefault();
        setSpacePressed(true);
      } else if (e.key.toLowerCase() === 'f' && e.target === document.body) {
        handleFitToScreen();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setSpacePressed(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [spacePressed, handleFitToScreen]);

  // Focal wheel zoom. Attached natively with passive:false — React registers
  // wheel as passive, so preventDefault() there was a no-op and the page
  // scrolled or browser-zoomed under the cursor.
  const wheelState = { activeMovingImage, showPageFrame: pageDims.showPageFrame, paper, onPaperChange, hasCanvas: !!processedCanvas };
  const wheelStateRef = useRef(wheelState);
  useEffect(() => {
    wheelStateRef.current = wheelState;
  });
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const st = wheelStateRef.current;
      if (!st.hasCanvas) return;

      // Alt/Shift + wheel while framing: zoom the photo inside the page
      if (st.activeMovingImage && st.showPageFrame && st.onPaperChange && (e.altKey || e.shiftKey)) {
        const zoomStep = e.deltaY < 0 ? 0.08 : -0.08;
        const currZoom = st.paper?.imageZoom ?? 1.0;
        const newZoom = Math.max(0.2, Math.min(5.0, parseFloat((currZoom + zoomStep).toFixed(2))));
        st.onPaperChange({ imageZoom: newZoom });
        return;
      }

      const rect = el.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      const prevScale = scaleRef.current;
      const prevOffset = offsetRef.current;
      const zoomFactor = e.deltaY < 0 ? 1.15 : 0.87;
      const newScale = Math.min(10, Math.max(0.08, prevScale * zoomFactor));
      setScale(newScale);
      setOffset({
        x: mouseX - (mouseX - prevOffset.x) * (newScale / prevScale),
        y: mouseY - (mouseY - prevOffset.y) * (newScale / prevScale),
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  // Smooth sync for direct image dragging
  const throttledPaperChange = useMemo(() => {
    if (!onPaperChange) return null;
    return throttleRaf((updates: Partial<PaperConfig>) => {
      onPaperChange(updates);
    });
  }, [onPaperChange]);
  useEffect(() => () => throttledPaperChange?.cancel(), [throttledPaperChange]);

  const clampImageOffset = (x: number, y: number) => {
    if (pageDims.fitMode !== 'cover') return { x, y };
    const minX = Math.round(pageDims.pageW - pageDims.imgDisplayW);
    const minY = Math.round(pageDims.pageH - pageDims.imgDisplayH);
    return { x: Math.min(0, Math.max(minX, x)), y: Math.min(0, Math.max(minY, y)) };
  };

  const moveImageTo = (clientX: number, clientY: number) => {
    const dx = (clientX - dragImageStartRef.current.clientX) / scale;
    const dy = (clientY - dragImageStartRef.current.clientY) / scale;
    const next = clampImageOffset(
      Math.round(dragImageStartRef.current.initX + dx),
      Math.round(dragImageStartRef.current.initY + dy)
    );
    const updates = { imageOffsetX: next.x, imageOffsetY: next.y };
    if (throttledPaperChange) throttledPaperChange(updates);
    else onPaperChange?.(updates);
  };

  const moveSplitTo = (clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const displayX = offset.x + pageDims.imgOffsetX * scale;
    const displayW = pageDims.imgDisplayW * scale;
    if (displayW <= 0) return;
    const rel = clientX - rect.left - displayX;
    setSplitPos(Math.max(0.02, Math.min(0.98, rel / displayW)));
  };

  const beginImageDrag = (clientX: number, clientY: number) => {
    isDraggingImageRef.current = true;
    setIsDraggingImage(true);
    dragImageStartRef.current = {
      clientX,
      clientY,
      initX: paper?.imageOffsetX ?? 0,
      initY: paper?.imageOffsetY ?? 0,
    };
  };

  // Drag pan handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button === 1 || (e.button === 0 && spacePressed)) {
      setIsDragging(true);
      setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
    } else if (e.button === 0 && activeMovingImage && pageDims.showPageFrame) {
      beginImageDrag(e.clientX, e.clientY);
    } else if (e.button === 0) {
      setIsDragging(true);
      setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isDraggingSplit) {
      moveSplitTo(e.clientX);
      return;
    }
    if (isDraggingImageRef.current) {
      moveImageTo(e.clientX, e.clientY);
      return;
    }
    if (isDragging) {
      setOffset({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
    }
  };

  // Mobile Touch Gestures (Pinch zoom & Touch pan / Move Image)
  const touchStartDist = useRef<number | null>(null);
  const touchStartScale = useRef<number>(1);
  const touchStartOffset = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const touchStartPoint = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 1) {
      if (isDraggingSplit) return;
      if (activeMovingImage && pageDims.showPageFrame) {
        beginImageDrag(e.touches[0].clientX, e.touches[0].clientY);
      } else {
        setIsDragging(true);
        const touch = e.touches[0];
        setDragStart({ x: touch.clientX - offset.x, y: touch.clientY - offset.y });
      }
    } else if (e.touches.length === 2) {
      setIsDragging(false);
      isDraggingImageRef.current = false;
      setIsDraggingImage(false);
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      touchStartDist.current = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      touchStartScale.current = scale;
      touchStartOffset.current = { ...offset };
      touchStartPoint.current = {
        x: (t1.clientX + t2.clientX) / 2,
        y: (t1.clientY + t2.clientY) / 2,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 1 && isDraggingSplit) {
      moveSplitTo(e.touches[0].clientX);
      return;
    }
    if (e.touches.length === 1 && isDraggingImageRef.current) {
      moveImageTo(e.touches[0].clientX, e.touches[0].clientY);
      return;
    }
    if (e.touches.length === 1 && isDragging) {
      const touch = e.touches[0];
      setOffset({ x: touch.clientX - dragStart.x, y: touch.clientY - dragStart.y });
    } else if (e.touches.length === 2 && touchStartDist.current && containerRef.current) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      const newScale = Math.min(10, Math.max(0.08, touchStartScale.current * (dist / touchStartDist.current)));

      const rect = containerRef.current.getBoundingClientRect();
      const midX = touchStartPoint.current.x - rect.left;
      const midY = touchStartPoint.current.y - rect.top;
      const ratio = newScale / touchStartScale.current;
      setScale(newScale);
      setOffset({
        x: midX - (midX - touchStartOffset.current.x) * ratio,
        y: midY - (midY - touchStartOffset.current.y) * ratio,
      });
    }
  };

  const endPointer = () => {
    setIsDragging(false);
    setIsDraggingSplit(false);
    isDraggingImageRef.current = false;
    setIsDraggingImage(false);
    touchStartDist.current = null;
  };

  // Render image onto the main viewport canvas. Normal mode is image only —
  // the grid lives on the page layer. Compare mode composites both halves
  // here, drawn at preview resolution but measured in full-res units.
  useEffect(() => {
    const canvas = mainCanvasRef.current;
    if (!canvas || !processedCanvas) return;

    const width = processedCanvas.width;
    const height = processedCanvas.height;
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);

    if (holdOriginal && rawImageCanvas) {
      ctx.drawImage(rawImageCanvas, 0, 0, width, height);
    } else if (showCompare && rawImageCanvas) {
      const splitX = Math.round(width * splitPos);

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, splitX, height);
      ctx.clip();
      ctx.drawImage(rawImageCanvas, 0, 0, width, height);
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.rect(splitX, 0, width - splitX, height);
      ctx.clip();
      ctx.drawImage(processedCanvas, 0, 0);
      // Grid in full-res units, scaled down to the preview pixels
      const k = width / Math.max(1, fullW);
      ctx.scale(k, height / Math.max(1, fullH));
      drawGridOverlay(ctx, fullW, fullH, grid, true, paper);
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(splitX, 0);
      ctx.lineTo(splitX, height);
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.drawImage(processedCanvas, 0, 0);
    }
  }, [processedCanvas, rawImageCanvas, grid, showCompare, splitPos, holdOriginal, paper, fullW, fullH]);

  // Grid on the page layer. Drawn in full-res page units through a scale
  // transform so the pixel buffer stays under GRID_LAYER_MAX_PX.
  useEffect(() => {
    const canvas = gridCanvasRef.current;
    if (!canvas || !processedCanvas) return;

    const { pageW, pageH, imgOffsetX, imgOffsetY, imgDisplayW, imgDisplayH, showPageFrame } = pageDims;
    if (pageW === 0) return;

    const k = Math.min(1, GRID_LAYER_MAX_PX / Math.max(pageW, pageH));
    const bufW = Math.max(1, Math.round(pageW * k));
    const bufH = Math.max(1, Math.round(pageH * k));
    if (canvas.width !== bufW) canvas.width = bufW;
    if (canvas.height !== bufH) canvas.height = bufH;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, bufW, bufH);
    if (showCompare || holdOriginal) return;

    ctx.scale(k, k);

    const isCustomOrContain = paper?.fitMode && paper.fitMode !== 'cover';
    const target = paper?.gridTarget || (isCustomOrContain ? 'image' : 'paper');

    if (target === 'image' && showPageFrame && imgDisplayW > 0 && imgDisplayH > 0) {
      drawGridOverlayOnRect(ctx, imgOffsetX, imgOffsetY, imgDisplayW, imgDisplayH, grid, true, paper, pageW);
    } else {
      drawGridOverlay(ctx, pageW, pageH, grid, true, paper);
    }

    if (paper?.showRulerMargins) {
      const scaleInfo = calculatePaperGridScale(pageW, pageH, grid.rows, grid.columns, paper, 0, grid);
      const rulerThickness = Math.max(26, Math.round(Math.min(pageW, pageH) * 0.035));
      drawPhysicalRulerMargins(
        ctx,
        rulerThickness,
        rulerThickness,
        pageW - rulerThickness,
        pageH - rulerThickness,
        scaleInfo.paperWidthMm,
        scaleInfo.paperHeightMm,
        { theme: 'dark', rulerThickness }
      );
    }
  }, [processedCanvas, pageDims, grid, paper, showCompare, holdOriginal]);

  const isPanningCursor = spacePressed || isDragging;
  const canvasCursor = activeMovingImage
    ? isDraggingImage
      ? 'cursor-grabbing'
      : 'cursor-grab'
    : isPanningCursor
    ? 'cursor-grab active:cursor-grabbing'
    : 'cursor-crosshair';

  const { pageW, pageH, showPageFrame, imgDisplayW, imgDisplayH, imgOffsetX, imgOffsetY } = pageDims;
  const pageLabel = showPageFrame && paper ? `${paper.preset} · ${paper.orientation} (${paper.fitMode || 'cover'})` : '';

  return (
    <div
      ref={containerRef}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={endPointer}
      onMouseLeave={endPointer}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={endPointer}
      onTouchCancel={endPointer}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative flex-1 h-full w-full overflow-hidden select-none touch-none ${
        // The checkerboard signifies transparency. With no image loaded there
        // is nothing transparent to signify — show a calm ground instead.
        processedCanvas ? 'checkerboard-bg' : 'bg-canvas'
      } ${canvasCursor}`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleFileInputChange}
      />

      {/* Empty state */}
      {!processedCanvas && (
        <div className="absolute inset-0 flex items-center justify-center p-4 z-10 pointer-events-auto">
          <div
            className={`max-w-md w-full p-6 sm:p-8 rounded-2xl bg-surface border-2 border-dashed transition-colors shadow-e3 flex flex-col items-center text-center animate-dialog-in ${
              isDragOver ? 'border-accent bg-accent/5' : 'border-line'
            }`}
          >
            <div className="relative w-16 h-16 rounded-xl bg-sunken border border-line flex items-center justify-center mb-4 text-accent">
              <div className="absolute top-1.5 left-1.5 w-3 h-3 border-t-2 border-l-2 border-accent" />
              <div className="absolute top-1.5 right-1.5 w-3 h-3 border-t-2 border-r-2 border-accent" />
              <div className="absolute bottom-1.5 left-1.5 w-3 h-3 border-b-2 border-l-2 border-accent" />
              <div className="absolute bottom-1.5 right-1.5 w-3 h-3 border-b-2 border-r-2 border-accent" />
              <Upload className="w-7 h-7 stroke-[1.8]" aria-hidden="true" />
            </div>

            <h2 className="text-lg sm:text-xl font-semibold text-strong mb-2 tracking-tight">
              {isDragOver ? 'Drop to load' : 'Ready for Drafting'}
            </h2>
            <p className="text-xs sm:text-sm text-muted mb-5 max-w-xs sm:max-w-sm leading-relaxed">
              Add a reference photo to calibrate grid lines, scale it to physical paper, and apply sketch filters.
            </p>

            <button
              onClick={() => (onTriggerUpload ? onTriggerUpload() : fileInputRef.current?.click())}
              className="w-full sm:w-auto min-h-11 px-6 py-3 rounded-md bg-accent hover:bg-accent-lo text-oncolor font-semibold text-sm transition-colors active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer touch-manipulation"
            >
              <Upload className="w-4 h-4 stroke-[2.5]" />
              <span>Upload Reference Photo</span>
            </button>

            <span className="mt-3.5 text-2xs font-mono tracking-wider text-faint uppercase">
              PNG · JPG · WebP
            </span>
          </div>
        </div>
      )}

      {/* Processing indicator */}
      {isProcessing && (
        <div className="absolute top-3 left-3 z-20 flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface/90 backdrop-blur-xl border border-line text-xs text-accent font-medium shadow-e3 pointer-events-none">
          <div className="w-2.5 h-2.5 rounded-full border-2 border-accent border-t-transparent animate-spin" />
          <span>Rendering…</span>
        </div>
      )}

      {/* Move-image banner. Always shown in move mode so there is always a way out. */}
      {activeMovingImage && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface/95 backdrop-blur-2xl border border-accent/40 text-xs text-strong font-medium shadow-e4 animate-fade-in max-w-[92vw]">
          <Move className="w-3.5 h-3.5 text-accent animate-pulse shrink-0" />
          <span className="truncate">Drag photo to frame inside {paper?.preset}</span>
          <button
            onClick={handleToggleMove}
            className="ml-1 min-h-7 px-2.5 py-0.5 rounded-full bg-accent hover:bg-accent-lo text-oncolor font-bold text-2xs transition-colors shrink-0 touch-manipulation"
          >
            Done
          </button>
        </div>
      )}

      {/* Page + image + grid, in full-res units, scaled by the viewport */}
      {processedCanvas && (
        <div
          style={{
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
            transformOrigin: '0 0',
            transition: isDragging || isDraggingImage ? 'none' : 'transform 0.05s ease-out',
            width: pageW,
            height: pageH,
            backgroundColor: showPageFrame && pageDims.backgroundColor !== 'transparent' ? pageDims.backgroundColor : 'transparent',
            overflow: showPageFrame ? 'hidden' : 'visible',
            boxShadow: showPageFrame ? '0 8px 60px rgba(0,0,0,0.55), 0 2px 8px rgba(0,0,0,0.35)' : '0 2px 20px rgba(0,0,0,0.4)',
            borderRadius: showPageFrame ? 2 : 0,
            willChange: 'transform',
          }}
          className="absolute top-0 left-0"
        >
          {showPageFrame && (
            <div
              className={`absolute inset-0 pointer-events-none z-10 transition-all ${
                activeMovingImage ? 'border-2 border-accent ring-4 ring-accent/20 shadow-e4' : ''
              }`}
            >
              <div className="absolute top-0 left-0 w-5 h-5 border-t-2 border-l-2 border-accent/60" />
              <div className="absolute top-0 right-0 w-5 h-5 border-t-2 border-r-2 border-accent/60" />
              <div className="absolute bottom-0 left-0 w-5 h-5 border-b-2 border-l-2 border-accent/60" />
              <div className="absolute bottom-0 right-0 w-5 h-5 border-b-2 border-r-2 border-accent/60" />
              {pageLabel && (
                <div className="absolute bottom-1 right-2 flex items-center gap-1 text-2xs font-mono font-bold text-white/40 uppercase tracking-widest select-none">
                  <FileText style={{ width: 8, height: 8 }} />
                  {pageLabel}
                </div>
              )}
            </div>
          )}

          <canvas
            ref={mainCanvasRef}
            className="block absolute"
            style={{
              left: imgOffsetX,
              top: imgOffsetY,
              imageRendering: scale > 1.5 ? 'pixelated' : 'auto',
              width: imgDisplayW,
              height: imgDisplayH,
            }}
          />

          {!showCompare && !holdOriginal && (
            <canvas
              ref={gridCanvasRef}
              className="absolute top-0 left-0 pointer-events-none z-5"
              style={{ width: pageW, height: pageH }}
            />
          )}

          {showCompare && !holdOriginal && (
            <>
              <div className="absolute top-3 left-3 pointer-events-none z-10 px-2 py-1 rounded bg-surface backdrop-blur-md text-2xs font-semibold text-muted border border-accent/40 shadow">
                Original Photo
              </div>
              <div className="absolute top-3 right-3 pointer-events-none z-10 px-2 py-1 rounded bg-accent/20 backdrop-blur-md text-2xs font-semibold text-accent border border-accent/40 shadow">
                Processed + Grid
              </div>
              <div
                onMouseDown={(e) => { e.stopPropagation(); setIsDraggingSplit(true); }}
                onTouchStart={(e) => { e.stopPropagation(); setIsDraggingSplit(true); }}
                style={{
                  left: imgOffsetX + imgDisplayW * splitPos,
                  top: imgOffsetY,
                  height: imgDisplayH,
                  // Handle stays a constant on-screen size regardless of zoom
                  width: 44 / scale,
                  marginLeft: -22 / scale,
                }}
                className="absolute flex items-center justify-center cursor-ew-resize group z-10 touch-none"
              >
                <div
                  style={{ width: 28 / scale, height: 28 / scale }}
                  className="rounded-full bg-accent text-oncolor flex items-center justify-center group-hover:scale-110 transition-transform shadow-e2"
                >
                  <div className="flex" style={{ gap: 2 / scale }}>
                    <div className="bg-canvas rounded-full" style={{ width: 2 / scale, height: 12 / scale }} />
                    <div className="bg-canvas rounded-full" style={{ width: 2 / scale, height: 12 / scale }} />
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Floating HUD */}
      {processedCanvas && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-0.5 sm:gap-1 px-2 py-1 rounded-xl bg-surface/92 backdrop-blur-xl border border-line shadow-e4 text-muted max-w-[calc(100%-1rem)] select-none">
          <button
            onClick={handleFitToScreen}
            className="min-h-9 px-2 py-1 rounded-lg text-xs font-semibold text-strong hover:bg-accent/15 hover:text-accent transition-colors shrink-0 active:scale-95 touch-manipulation"
            title="Fit to screen (F)"
          >
            Fit
          </button>

          <button
            onClick={handle100Percent}
            className="hidden sm:block min-h-9 px-2 py-1 rounded-lg text-xs font-mono font-medium text-muted hover:text-strong hover:bg-accent/15 transition-colors shrink-0 active:scale-95"
            title="Zoom to 100% (1:1 actual pixels)"
          >
            100%
          </button>

          <div className="w-px h-3.5 bg-line mx-0.5 shrink-0" />

          <button
            onClick={() => setScale((prev) => Math.max(0.08, prev * 0.85))}
            className="min-h-9 min-w-9 p-1.5 rounded-lg hover:bg-accent/15 hover:text-strong text-muted transition-colors shrink-0 active:scale-95 flex items-center justify-center touch-manipulation"
            title="Zoom Out"
            aria-label="Zoom out"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => (Math.abs(scale - 1) < 0.05 ? handleFitToScreen() : handle100Percent())}
            className="min-h-9 w-11 text-center text-xs font-mono font-medium text-accent hover:underline shrink-0 transition-colors touch-manipulation"
            title="Click to toggle 100% / Fit"
          >
            {Math.round(scale * 100)}%
          </button>

          <button
            onClick={() => setScale((prev) => Math.min(10, prev * 1.15))}
            className="min-h-9 min-w-9 p-1.5 rounded-lg hover:bg-accent/15 hover:text-strong text-muted transition-colors shrink-0 active:scale-95 flex items-center justify-center touch-manipulation"
            title="Zoom In"
            aria-label="Zoom in"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>

          <div className="w-px h-3.5 bg-line mx-0.5 shrink-0" />

          <button
            onMouseDown={() => setHoldOriginal(true)}
            onMouseUp={() => setHoldOriginal(false)}
            onMouseLeave={() => setHoldOriginal(false)}
            onTouchStart={(e) => { e.preventDefault(); setHoldOriginal(true); }}
            onTouchEnd={() => setHoldOriginal(false)}
            onTouchCancel={() => setHoldOriginal(false)}
            onContextMenu={(e) => e.preventDefault()}
            className={`min-h-9 min-w-9 p-1.5 rounded-lg transition-all shrink-0 active:scale-95 flex items-center justify-center touch-manipulation ${
              holdOriginal ? 'bg-accent text-oncolor font-bold shadow-e2' : 'hover:bg-accent/15 text-muted hover:text-strong'
            }`}
            title="Press & hold to view original photo"
            aria-label="Hold to view original photo"
          >
            <Eye className="w-4 h-4" />
          </button>

          {onPaperChange && (
            <button
              onClick={() => onPaperChange({ showRulerMargins: !paper?.showRulerMargins })}
              className={`min-h-9 min-w-9 p-1.5 rounded-lg transition-all shrink-0 active:scale-95 flex items-center justify-center touch-manipulation ${
                paper?.showRulerMargins ? 'bg-accent text-oncolor font-bold shadow-e2' : 'hover:bg-accent/15 text-muted hover:text-strong'
              }`}
              title={paper?.showRulerMargins ? 'Hide physical ruler margins' : 'Show physical ruler margins (1:1 mm)'}
              aria-pressed={!!paper?.showRulerMargins}
              aria-label="Toggle ruler margins"
            >
              <Ruler className="w-4 h-4" />
            </button>
          )}

          {showPageFrame && (
            <button
              onClick={handleToggleMove}
              className={`min-h-9 min-w-9 p-1.5 rounded-lg transition-all shrink-0 active:scale-95 flex items-center justify-center touch-manipulation ${
                activeMovingImage ? 'bg-accent text-oncolor font-bold shadow-e2' : 'hover:bg-accent/15 text-muted hover:text-strong'
              }`}
              title={activeMovingImage ? 'Done moving photo' : 'Move / frame photo inside page'}
              aria-pressed={!!activeMovingImage}
              aria-label="Move photo inside page"
            >
              <Move className="w-4 h-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
