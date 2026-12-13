'use client';

import Link from 'next/link';
import type { SelectedCardInfo } from '@/components/three/SpiralScene';
import { siteConfig } from '@/data/site';
import {
  GALLERY_SLOT_COUNT,
  lerp,
  smootherstep,
  type ScenePose,
} from '@/lib/animation';

interface HeroProps {
  trackRef: React.RefObject<HTMLDivElement | null>;
  pose: ScenePose;
  reducedMotion: boolean;
  slots: SelectedCardInfo[];
  manualCard: SelectedCardInfo | null;
  onSelectSlot: (slotIndex: number) => void;
  onFlipCard: () => void;
  onClearManualCard: () => void;
}

export default function Hero({
  trackRef,
  pose,
  reducedMotion,
  slots,
  manualCard,
  onSelectSlot,
  onFlipCard,
  onClearManualCard,
}: HeroProps) {
  const p = reducedMotion ? 1 : pose.introProgress;
  const reveal = reducedMotion ? 1 : pose.landingReveal;

  const activeSlotIdx = pose.gallery.activeSlotIndex;
  const activeCard =
    manualCard || (activeSlotIdx >= 0 ? slots[activeSlotIdx] ?? null : null);
  const uiOpacity = reducedMotion ? 0 : pose.gallery.galleryUiOpacity;

  // Transition frame emerging into the straight Landing Page
  const bridgeOpacity = reducedMotion
    ? 0
    : smootherstep(0.76, 0.86, p) * (1 - smootherstep(0.92, 0.99, p));
  const bridgeProgress = smootherstep(0.76, 0.94, p);
  const morphWidth = lerp(120, 1040, bridgeProgress);
  const morphHeight = lerp(120, 460, bridgeProgress);
  const morphRadius = lerp(999, 16, bridgeProgress);

  const ruleWidthPct = smootherstep(0.8, 0.95, p) * 48;

  return (
    <section
      ref={trackRef}
      aria-label="Interactive 3D gallery and introduction"
      className={`pointer-events-none ${
        reducedMotion ? 'relative min-h-[88vh]' : 'relative h-[460vh] sm:h-[520vh]'
      }`}
    >
      <div
        id="landing"
        className="pointer-events-none sticky top-0 flex h-screen w-full items-center justify-center overflow-hidden px-6 sm:px-8"
      >
        {/* Inside the eye-level turning gallery: Bottom-left editorial serif card & Right-edge Index rail */}
        {uiOpacity > 0.02 && activeCard && (
          <>
            <div
              className="pointer-events-auto fixed bottom-8 left-6 z-30 max-w-sm sm:bottom-10 sm:left-10"
              style={{ opacity: uiOpacity }}
            >
              <div className="mb-3 flex items-center gap-3 font-mono text-[11px] tracking-[0.18em] text-[#efe9dc]/75">
                <span className="h-[1px] w-7 bg-[#efe9dc]/45" />
                <span>
                  {String((activeCard.slotIndex ?? activeSlotIdx) + 1).padStart(2, '0')} /{' '}
                  {String(slots.length || GALLERY_SLOT_COUNT).padStart(2, '0')}
                </span>
              </div>

              <h2 className="font-serif text-3xl font-normal tracking-[-0.02em] text-[#efe9dc] drop-shadow-[0_2px_16px_rgba(0,0,0,0.9)] sm:text-5xl">
                {activeCard.title}
              </h2>
              <p className="mt-1.5 text-xs tracking-[0.04em] text-[#efe9dc]/75 drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] sm:text-sm">
                {activeCard.subtitle}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-4">
                {activeCard.slug && (
                  <Link
                    href={`/projects/${activeCard.slug}`}
                    className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.16em] text-[#efe9dc] uppercase underline decoration-[#efe9dc]/40 underline-offset-4 hover:decoration-[#efe9dc]"
                  >
                    Step inside →
                  </Link>
                )}
                {activeCard.url && (
                  <a
                    href={activeCard.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.16em] text-[#928d84] uppercase hover:text-[#efe9dc]"
                  >
                    Open in new tab ↗
                  </a>
                )}
                <button
                  type="button"
                  onClick={onFlipCard}
                  className="cursor-pointer font-mono text-[11px] tracking-[0.16em] text-[#efe9dc] uppercase underline decoration-[#efe9dc]/35 underline-offset-4 hover:decoration-[#efe9dc]"
                >
                  Flip card
                </button>
                {manualCard && (
                  <button
                    type="button"
                    onClick={onClearManualCard}
                    className="cursor-pointer font-mono text-[11px] tracking-[0.16em] text-[#928d84] uppercase hover:text-[#efe9dc]"
                  >
                    Auto cycle
                  </button>
                )}
              </div>
            </div>

            {/* Right-edge Project / Study Index Rail */}
            {slots.length > 0 && (
              <nav
                aria-label="Gallery index"
                className="pointer-events-auto fixed top-1/2 right-6 z-30 hidden -translate-y-1/2 flex-col items-end gap-2.5 md:flex lg:right-9"
                style={{ opacity: uiOpacity }}
              >
                {slots.map((slot, idx) => {
                  const isActive = idx === (manualCard ? manualCard.slotIndex : activeSlotIdx);
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => onSelectSlot(idx)}
                      className="group flex cursor-pointer items-center gap-3 text-right focus-visible:outline-none"
                    >
                      <span
                        className={`text-[11px] tracking-[0.06em] transition-colors duration-200 ${
                          isActive
                            ? 'font-medium text-[#efe9dc]'
                            : 'text-[#928d84]/75 group-hover:text-[#efe9dc]'
                        }`}
                      >
                        {slot.title.replace(/^Study \d+ — /, '')}
                      </span>
                      <span
                        className={`h-[1px] transition-all duration-300 ${
                          isActive
                            ? 'w-7 bg-[#efe9dc]'
                            : 'w-2.5 bg-[#928d84]/45 group-hover:w-4 group-hover:bg-[#efe9dc]/75'
                        }`}
                      />
                    </button>
                  );
                })}
              </nav>
            )}
          </>
        )}

        {/* Transition frame emerging into the straight Landing Page */}
        {bridgeOpacity > 0.01 && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed top-1/2 left-1/2 z-10 border border-[#efe9dc]/22 bg-[#030714]/45 backdrop-blur-[2px]"
            style={{
              width: `min(92vw, ${morphWidth}px)`,
              height: `min(72vh, ${morphHeight}px)`,
              borderRadius: `${morphRadius}px`,
              transform: 'translate(-50%, -50%)',
              opacity: bridgeOpacity,
            }}
          />
        )}

        {/* Straight Landing Page identity revealed at the end */}
        {reveal > 0.01 && (
          <div
            className={`relative z-20 mx-auto w-full max-w-4xl text-center ${
              reveal > 0.5 ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
            style={{
              opacity: reveal,
              transform: `translate3d(0, ${(1 - reveal) * 28}px, 0) scale(${lerp(0.94, 1, reveal)})`,
            }}
          >
            <div className="mx-auto mb-7 flex items-center justify-center gap-4">
              <span
                className="h-[1px] bg-[#efe9dc]/20"
                style={{ width: `${Math.round(ruleWidthPct)}px` }}
              />
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#efe9dc]/25 bg-[#070709]/60">
                <span className="h-1.5 w-1.5 rounded-full bg-[#d92b1e]" />
              </span>
              <span
                className="h-[1px] bg-[#efe9dc]/20"
                style={{ width: `${Math.round(ruleWidthPct)}px` }}
              />
            </div>

            <p className="mb-4 font-mono text-[11px] tracking-[0.26em] text-[#928d84] uppercase">
              {siteConfig.heroEyebrow}
            </p>

            <h1 className="mx-auto max-w-3xl font-serif text-4xl font-normal tracking-[-0.025em] text-[#efe9dc] sm:text-6xl lg:text-[4.6rem] lg:leading-[1.03]">
              {siteConfig.heroHeadline}
            </h1>

            <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-[#928d84] sm:text-lg">
              {siteConfig.heroSubheadline}
            </p>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <a
                href="#work"
                className="inline-flex items-center gap-3 rounded-full border border-[#efe9dc]/85 bg-[#efe9dc] px-6 py-3 text-xs font-medium tracking-[0.16em] text-[#070709] uppercase transition-transform duration-300 hover:-translate-y-0.5"
              >
                View Work
                <span aria-hidden="true">↓</span>
              </a>
              <a
                href="#about"
                className="inline-flex items-center gap-2 rounded-full border border-[#efe9dc]/20 bg-[#070709]/60 px-6 py-3 text-xs tracking-[0.16em] text-[#efe9dc] uppercase backdrop-blur-sm transition-colors hover:border-[#efe9dc]/45"
              >
                Practice
              </a>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
