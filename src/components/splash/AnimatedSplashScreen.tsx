'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

/** Longest the splash may ever stay on screen, whatever else happens. */
const HARD_DISMISS_MS = 3200;

/** Geometry of the mark, mirrored from BrandLogoMark. */
const FRAME_PERIMETER = 1280; // 4 × 320
const LINE_LENGTH = 320;

const SEEN_KEY = 'gridsketch_splash_seen';

/**
 * On the web the splash only needs to play once per session: a reload while
 * editing should not cost another second and a half. Native launches always
 * show it, since the OS splash is handing off to this one.
 */
function shouldSkipSplash(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const isNative = !!(window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.();
    if (isNative) return false;
    return sessionStorage.getItem(SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function AnimatedSplashScreen() {
  const [isDismissed, setIsDismissed] = useState(() => shouldSkipSplash());

  const containerRef = useRef<HTMLDivElement>(null);
  const tileRef = useRef<SVGGElement>(null);
  const cellRef = useRef<SVGRectElement>(null);
  const frameRef = useRef<SVGRectElement>(null);
  const vLineRef = useRef<SVGLineElement>(null);
  const hLineRef = useRef<SVGLineElement>(null);
  const cropRef = useRef<SVGGElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const taglineRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);

  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const dismissedRef = useRef(false);

  const finish = useCallback(() => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    try {
      sessionStorage.setItem(SEEN_KEY, '1');
    } catch {
      // Private mode or storage disabled: the splash simply replays.
    }
    setIsDismissed(true);
  }, []);

  // Dismiss on tap, skipping the rest of the sequence.
  const handleSkip = useCallback(() => {
    if (dismissedRef.current) return;
    timelineRef.current?.kill();
    if (!containerRef.current) {
      finish();
      return;
    }
    gsap.to(containerRef.current, {
      opacity: 0,
      duration: 0.2,
      ease: 'power2.out',
      onComplete: finish,
    });
  }, [finish]);

  useEffect(() => {
    if (dismissedRef.current || isDismissed) return;
    let cancelled = false;

    // Hand off from the native Capacitor splash as soon as this component is
    // mounted and ready to animate.
    //
    // The native splash exists only to cover the web layer booting — it is a
    // static image the OS shows before any of our JS runs. Letting it sit for
    // its full duration AND then animating here is what made the splash feel
    // like it played twice. Hiding it the moment we can animate turns that
    // into a single continuous handoff, and the animation below still runs on
    // every platform.
    (async () => {
      try {
        const { SplashScreen } = await import('@capacitor/splash-screen');
        if (cancelled) return;
        await SplashScreen.hide({ fadeOutDuration: 200 });
      } catch {
        // Web, or the plugin is unavailable: nothing to hand off from.
      }
    })();

    // Safety net. The animation is the normal way out, but it is driven by
    // requestAnimationFrame — which a backgrounded tab or an aggressively
    // throttled device may never deliver. Without this the splash could
    // stay up indefinitely with no way past it.
    const hardStop = window.setTimeout(finish, HARD_DISMISS_MS);

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const ctx = gsap.context(() => {
      // Resting state, shared by both paths.
      const settle = () => {
        gsap.set([frameRef.current, vLineRef.current, hLineRef.current], {
          strokeDashoffset: 0,
          opacity: 1,
        });
        gsap.set(cellRef.current, { scaleY: 1, opacity: 1 });
        gsap.set([cropRef.current, titleRef.current, taglineRef.current], { opacity: 1 });
        gsap.set(titleRef.current, { y: 0 });
        gsap.set(progressRef.current, { width: '100%' });
      };

      if (reduceMotion) {
        // No motion: present the finished composition, hold, fade out.
        settle();
        gsap.set(tileRef.current, { opacity: 1, scale: 1 });
        const tl = gsap.timeline({ onComplete: finish });
        timelineRef.current = tl;
        tl.to({}, { duration: 0.9 });
        tl.to(containerRef.current, { opacity: 0, duration: 0.3, ease: 'power2.out' });
        return;
      }

      // Initial state
      gsap.set(tileRef.current, { opacity: 0, scale: 0.94, transformOrigin: '256px 256px' });
      gsap.set(frameRef.current, {
        strokeDasharray: FRAME_PERIMETER,
        strokeDashoffset: FRAME_PERIMETER,
      });
      gsap.set([vLineRef.current, hLineRef.current], {
        strokeDasharray: LINE_LENGTH,
        strokeDashoffset: LINE_LENGTH,
      });
      gsap.set(cellRef.current, { scaleY: 0, transformOrigin: '336px 96px' });
      gsap.set(cropRef.current, { opacity: 0 });
      gsap.set(titleRef.current, { opacity: 0, y: 10 });
      gsap.set(taglineRef.current, { opacity: 0 });
      gsap.set(progressRef.current, { width: '0%' });

      const tl = gsap.timeline({
        onComplete: () => {
          gsap.to(containerRef.current, {
            opacity: 0,
            duration: 0.32,
            ease: 'power2.inOut',
            onComplete: finish,
          });
        },
      });
      timelineRef.current = tl;

      // 1 — the tile arrives
      tl.to(tileRef.current, { opacity: 1, scale: 1, duration: 0.32, ease: 'power3.out' }, 0);

      // 2 — the grid draws itself
      tl.to(frameRef.current, { strokeDashoffset: 0, duration: 0.45, ease: 'power2.inOut' }, 0.1);
      tl.to(
        [vLineRef.current, hLineRef.current],
        { strokeDashoffset: 0, duration: 0.32, stagger: 0.06, ease: 'power2.out' },
        0.3
      );

      // 3 — the active cell fills: the "sketch" beat
      tl.to(cellRef.current, { scaleY: 1, duration: 0.3, ease: 'power3.out' }, 0.45);

      // 4 — crop marks register
      tl.to(cropRef.current, { opacity: 1, duration: 0.25, ease: 'power1.out' }, 0.55);

      // 5 — wordmark and tagline
      tl.to(titleRef.current, { opacity: 1, y: 0, duration: 0.35, ease: 'power3.out' }, 0.55);
      tl.to(taglineRef.current, { opacity: 1, duration: 0.35, ease: 'power2.out' }, 0.68);

      // 6 — progress runs under the whole reveal
      tl.to(progressRef.current, { width: '100%', duration: 0.7, ease: 'power1.inOut' }, 0.45);

      tl.to({}, { duration: 0.15 });
    }, containerRef);

    return () => {
      cancelled = true;
      window.clearTimeout(hardStop);
      ctx.revert();
    };
  }, [finish, isDismissed]);

  if (isDismissed) return null;

  return (
    <div
      ref={containerRef}
      onClick={handleSkip}
      role="status"
      aria-label="GridSketch is starting"
      className="fixed inset-0 z-[99999] flex flex-col items-center justify-center select-none overflow-hidden cursor-pointer bg-canvas"
    >
      {/* Single restrained wash — no competing coloured orbs. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/[0.06] blur-[120px]"
      />

      <div className="relative z-10 flex flex-col items-center">
        {/* Mark */}
        <svg
          width="112"
          height="112"
          viewBox="0 0 512 512"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <g ref={tileRef}>
            <rect width="512" height="512" rx="114" fill="var(--color-surface)" />
            <rect
              x="1.25"
              y="1.25"
              width="509.5"
              height="509.5"
              rx="113"
              fill="none"
              stroke="var(--color-line-strong)"
              strokeWidth="2.5"
            />

            <rect
              ref={cellRef}
              x="256"
              y="96"
              width="160"
              height="160"
              fill="var(--color-accent)"
            />

            <g
              ref={cropRef}
              stroke="var(--color-accent)"
              strokeWidth="14"
              opacity="0.5"
              strokeLinecap="round"
              fill="none"
            >
              <path d="M 48 76 V 48 H 76" />
              <path d="M 436 48 H 464 V 76" />
              <path d="M 464 436 V 464 H 436" />
              <path d="M 76 464 H 48 V 436" />
            </g>

            <g stroke="var(--color-strong)" strokeWidth="40" strokeLinecap="square" fill="none">
              <rect ref={frameRef} x="96" y="96" width="320" height="320" />
              <line ref={vLineRef} x1="256" y1="96" x2="256" y2="416" />
              <line ref={hLineRef} x1="96" y1="256" x2="416" y2="256" />
            </g>
          </g>
        </svg>

        {/* Wordmark */}
        <div
          ref={titleRef}
          className="mt-6 flex items-center text-2xl font-semibold tracking-tight sm:text-3xl"
        >
          <span className="text-strong">Grid</span>
          <span className="text-accent">Sketch</span>
        </div>

        <div
          ref={taglineRef}
          className="mt-1.5 font-mono text-2xs uppercase tracking-[0.28em] text-muted"
        >
          Precision Drafting Studio
        </div>

        {/* Progress */}
        <div className="mt-7 h-px w-36 overflow-hidden rounded-full bg-line">
          <div ref={progressRef} className="h-full w-0 bg-accent" />
        </div>
      </div>
    </div>
  );
}
