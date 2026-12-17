'use client';

import React from 'react';
import Link from 'next/link';
import {
  Grid3X3,
  ArrowLeft,
  Compass,
  Sparkles,
  Layers,
  Ruler,
  Home,
} from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandLogo';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col bg-canvas text-strong selection:bg-accent/30 selection:text-accent relative overflow-hidden font-sans">
      {/* Background Architectural Drafting Grid Pattern */}
      <div
        className="absolute inset-0 pointer-events-none opacity-20"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(125, 211, 252, 0.12) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(125, 211, 252, 0.12) 1px, transparent 1px)
          `,
          backgroundSize: '40px 40px',
        }}
      />

      {/* Ambient Glow Orbs */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[550px] bg-accent/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-[350px] h-[350px] bg-accent/5 rounded-full blur-3xl pointer-events-none" />

      {/* Top Minimal Navigation */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-6 py-6 flex items-center justify-between border-b border-hairline">
        <Link
          href="/"
          className="flex items-center gap-2 group focus:outline-none focus:ring-2 focus:ring-accent/50 rounded-lg"
        >
          <BrandLogo size="md" />
        </Link>

        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="hidden sm:flex items-center gap-1.5 text-xs text-muted hover:text-strong transition-colors px-3 py-1.5 rounded-lg hover:bg-white/5"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Home</span>
          </Link>
          <Link
            href="/editor"
            className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-accent text-oncolor hover:bg-accent transition-all shadow-e2 hover:"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Open Studio</span>
          </Link>
        </div>
      </header>

      {/* Main Content Viewport */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-2xl text-center space-y-8">
          {/* Visual 404 Drafting Grid Matrix */}
          <div className="inline-block mx-auto relative group">
            <div className="p-4 rounded-2xl bg-canvas/90 backdrop-blur-xl border border-accent/40 shadow-e4 shadow-black/60 relative">
              {/* Corner crosshairs */}
              <div className="absolute top-2 left-2 w-2.5 h-2.5 border-t-2 border-l-2 border-accent" />
              <div className="absolute top-2 right-2 w-2.5 h-2.5 border-t-2 border-r-2 border-accent" />
              <div className="absolute bottom-2 left-2 w-2.5 h-2.5 border-b-2 border-l-2 border-accent" />
              <div className="absolute bottom-2 right-2 w-2.5 h-2.5 border-b-2 border-r-2 border-accent" />

              {/* 3x3 Mock Grid with "4 0 4" in the middle */}
              <div className="grid grid-cols-3 gap-2 w-64 h-64 font-mono select-none">
                {/* Row 1 */}
                <div className="rounded-lg bg-surface border border-hairline flex flex-col items-center justify-center p-2 text-faint text-2xs">
                  <span>A1</span>
                </div>
                <div className="rounded-lg bg-surface border border-hairline flex flex-col items-center justify-center p-2 text-faint text-2xs">
                  <span>B1</span>
                </div>
                <div className="rounded-lg bg-surface border border-hairline flex flex-col items-center justify-center p-2 text-faint text-2xs">
                  <span>C1</span>
                </div>

                {/* Row 2: 4 - 0 - 4 Focal Cells */}
                <div className="rounded-lg bg-accent/10 border border-accent/30 flex flex-col items-center justify-center p-2 text-accent font-extrabold text-2xl shadow-inner">
                  <span>4</span>
                  <span className="text-2xs text-accent/70 font-normal mt-0.5">X-AXIS</span>
                </div>
                <div className="rounded-lg bg-gradient-to-br from-accent to-accent text-oncolor font-extrabold text-3xl flex flex-col items-center justify-center p-2 shadow-e3 scale-105 transition-transform">
                  <span>0</span>
                  <span className="text-2xs text-oncolor font-bold uppercase tracking-wider mt-0.5">
                    VOID
                  </span>
                </div>
                <div className="rounded-lg bg-accent/10 border border-accent/30 flex flex-col items-center justify-center p-2 text-accent font-extrabold text-2xl shadow-inner">
                  <span>4</span>
                  <span className="text-2xs text-accent/70 font-normal mt-0.5">Y-AXIS</span>
                </div>

                {/* Row 3 */}
                <div className="rounded-lg bg-surface border border-hairline flex flex-col items-center justify-center p-2 text-faint text-2xs">
                  <span>A3</span>
                </div>
                <div className="rounded-lg bg-surface border border-hairline flex flex-col items-center justify-center p-2 text-faint text-2xs">
                  <span>B3</span>
                </div>
                <div className="rounded-lg bg-surface border border-hairline flex flex-col items-center justify-center p-2 text-faint text-2xs">
                  <span>C3</span>
                </div>
              </div>

              {/* Status Badge */}
              <div className="mt-3 py-1 px-2.5 rounded-full bg-surface border border-hairline inline-flex items-center gap-1.5 text-xs text-accent font-mono">
                <Compass className="w-3 h-3 text-accent animate-spin" style={{ animationDuration: '8s' }} />
                <span>COORDINATE OUT OF BOUNDS</span>
              </div>
            </div>
          </div>

          {/* Heading & Explanation */}
          <div className="space-y-3">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              Canvas Margin Exceeded
            </h1>
            <p className="text-sm sm:text-base text-muted max-w-lg mx-auto leading-relaxed">
              The sheet or coordinate you requested does not exist on this paper. It may have been relocated, erased, or drafted on another canvas.
            </p>
          </div>

          {/* Action CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              href="/editor"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-accent hover:bg-accent text-oncolor font-bold text-sm shadow-e3 hover: transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <Grid3X3 className="w-4 h-4 stroke-[2.5]" />
              <span>Launch Studio Editor</span>
            </Link>

            <Link
              href="/"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-surface hover:bg-surface text-strong border border-accent/40 hover:border-accent/50 font-semibold text-sm transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <ArrowLeft className="w-4 h-4 text-muted" />
              <span>Return to Homepage</span>
            </Link>
          </div>

          {/* Helpful Artist Quick Shortcuts */}
          <div className="pt-6 border-t border-hairline">
            <span className="text-xs uppercase tracking-wider text-muted font-mono block mb-3">
              Helpful Atelier Shortcuts
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-left max-w-xl mx-auto">
              <Link
                href="/editor"
                className="p-3 rounded-xl bg-surface hover:bg-surface border border-hairline hover:border-accent/30 transition-all group"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-strong group-hover:text-accent transition-colors">
                  <Grid3X3 className="w-3.5 h-3.5 text-accent shrink-0" />
                  <span>Grid Sizing</span>
                </div>
                <p className="text-2xs text-muted mt-1">
                  Square 1:1, 2cm physical rules, & custom dimensions.
                </p>
              </Link>

              <Link
                href="/editor"
                className="p-3 rounded-xl bg-surface hover:bg-surface border border-hairline hover:border-accent/30 transition-all group"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-strong group-hover:text-accent transition-colors">
                  <Ruler className="w-3.5 h-3.5 text-accent shrink-0" />
                  <span>Paper Standards</span>
                </div>
                <p className="text-2xs text-muted mt-1">
                  A4, A3, Letter scaling & real-world millimetre metrics.
                </p>
              </Link>

              <Link
                href="/"
                className="p-3 rounded-xl bg-surface hover:bg-surface border border-hairline hover:border-accent/30 transition-all group"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-strong group-hover:text-accent transition-colors">
                  <Layers className="w-3.5 h-3.5 text-accent shrink-0" />
                  <span>Sample Gallery</span>
                </div>
                <p className="text-2xs text-muted mt-1">
                  Fine art portrait, still life, and anatomy references.
                </p>
              </Link>
            </div>
          </div>
        </div>
      </main>

      {/* Footer Minimal */}
      <footer className="relative z-10 w-full max-w-6xl mx-auto px-6 py-6 border-t border-hairline flex items-center justify-between text-xs text-muted">
        <span>© {new Date().getFullYear()} GridSketch Atelier. All rights reserved.</span>
        <div className="flex items-center gap-4">
          <Link href="/" className="hover:text-strong transition-colors">
            Home
          </Link>
          <Link href="/editor" className="hover:text-strong transition-colors">
            Editor
          </Link>
        </div>
      </footer>
    </div>
  );
}
