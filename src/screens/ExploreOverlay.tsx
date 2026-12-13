'use client';

import { useState } from 'react';
import { PLANET_ORDER, type PlanetId } from '@/config/assets';
import { DAILY_SPACE_FACTS, PLANETS, getDailySpaceFact } from '@/data/planets';
import type { OrbitalMode, SizeScaleMode } from '@/hooks/useSolarisState';
import { TOTAL_CONFIRMED_MOONS } from '@/data/moons';
import type { InspectTarget } from '@/components/three/SolarisCanvas';
import PlanetDetailSheet from '@/components/PlanetDetailSheet';
import { solarisAudio } from '@/utils/audio';

interface ExploreOverlayProps {
  heroDismissed: boolean;
  onDismissHero: () => void;
  selectedTarget: InspectTarget;
  onSelectTarget: (target: InspectTarget) => void;
  orbitalMode: OrbitalMode;
  onChangeOrbitalMode: (mode: OrbitalMode) => void;
  showOrbits: boolean;
  onToggleOrbits: () => void;
  showMoons: boolean;
  onToggleMoons: () => void;
  sizeScale: SizeScaleMode;
  onToggleSizeScale: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onResetCamera: () => void;
  favorites: PlanetId[];
  onToggleFavorite: (id: PlanetId) => void;
  onOpenCalculator: (id: PlanetId) => void;
}

export default function ExploreOverlay({
  heroDismissed,
  onDismissHero,
  selectedTarget,
  onSelectTarget,
  orbitalMode,
  onChangeOrbitalMode,
  showOrbits,
  onToggleOrbits,
  showMoons,
  onToggleMoons,
  sizeScale,
  onToggleSizeScale,
  soundEnabled,
  onToggleSound,
  onResetCamera,
  favorites,
  onToggleFavorite,
  onOpenCalculator,
}: ExploreOverlayProps) {
  const [factIndex, setFactIndex] = useState<number>(() => {
    const daily = getDailySpaceFact();
    const idx = DAILY_SPACE_FACTS.indexOf(daily);
    return idx >= 0 ? idx : 0;
  });
  const [showFactBanner, setShowFactBanner] = useState(true);

  const cycleFact = () => {
    solarisAudio.playChime('tap');
    setFactIndex((prev) => (prev + 1) % DAILY_SPACE_FACTS.length);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
      {/* Top Floating Header Bar */}
      <header className="pointer-events-auto flex items-center justify-between gap-3 px-4 pt-safe sm:px-6">
        <div className="solaris-glass-soft flex items-center gap-2.5 rounded-2xl px-3.5 py-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ffc857] shadow-[0_0_12px_#ffc857]" />
          <div className="leading-tight">
            <p className="text-xs font-semibold tracking-[0.26em] text-white">SOLARIS</p>
            <p className="hidden font-mono text-[9px] tracking-[0.14em] text-[#a8b4c8] sm:block">
              EXPLORE BEYOND WHAT YOU KNOW
            </p>
          </div>
        </div>

        {/* Compact Top-Right Utility Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="solaris-glass-soft hidden rounded-xl px-2.5 py-1.5 font-mono text-[10px] tracking-[0.12em] text-[#a8b4c8] xl:inline-flex">
            {sizeScale === 'true'
              ? `TRUE SIZE RATIO · ${TOTAL_CONFIRMED_MOONS} MOONS`
              : `SHOWCASE SCALE · ${TOTAL_CONFIRMED_MOONS} MOONS`}
          </span>

          <button
            type="button"
            onClick={() => {
              solarisAudio.playChime('tap');
              onToggleSizeScale();
            }}
            aria-pressed={sizeScale === 'true'}
            className={`solaris-glass-soft flex min-h-[40px] items-center gap-1.5 rounded-xl px-2.5 sm:px-3 text-xs font-medium transition ${
              sizeScale === 'true'
                ? 'border-[#ffc857]/55 text-[#ffc857]'
                : 'text-[#a8b4c8] hover:text-white'
            }`}
            title="Switch between Showcase scale and True Relative Size scale"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                sizeScale === 'true' ? 'bg-[#ffc857]' : 'bg-[#a8b4c8]/40'
              }`}
            />
            <span className="hidden sm:inline">
              {sizeScale === 'true' ? 'True Size' : 'Showcase'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              solarisAudio.playChime('tap');
              onToggleMoons();
            }}
            aria-pressed={showMoons}
            className={`solaris-glass-soft flex min-h-[40px] items-center gap-1.5 rounded-xl px-2.5 sm:px-3 text-xs font-medium transition ${
              showMoons ? 'border-[#9b72ff]/45 text-white' : 'text-[#a8b4c8]'
            }`}
            title={`Toggle all ${TOTAL_CONFIRMED_MOONS} planetary moons`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                showMoons ? 'bg-[#9b72ff]' : 'bg-[#a8b4c8]/40'
              }`}
            />
            <span className="hidden sm:inline">Moons</span>
          </button>

          <button
            type="button"
            onClick={() => {
              solarisAudio.playChime('tap');
              onToggleOrbits();
            }}
            aria-pressed={showOrbits}
            className={`solaris-glass-soft flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 text-xs font-medium transition ${
              showOrbits ? 'border-[#4da3ff]/40 text-white' : 'text-[#a8b4c8]'
            }`}
            title="Toggle orbital paths"
          >
            <span
              className={`h-2 w-2 rounded-full ${showOrbits ? 'bg-[#4da3ff]' : 'bg-[#a8b4c8]/40'}`}
            />
            <span className="hidden sm:inline">Orbits</span>
          </button>

          <button
            type="button"
            onClick={() => {
              solarisAudio.playChime('tap');
              onResetCamera();
            }}
            className="solaris-glass-soft flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-[#a8b4c8] transition hover:text-white"
            title="Reset camera view"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M3 3v5h5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="hidden sm:inline">Reset</span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={soundEnabled}
            aria-label={soundEnabled ? 'Mute ambient space audio' : 'Enable ambient space audio'}
            className={`solaris-glass-soft flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl px-2.5 transition ${
              soundEnabled ? 'border-[#9b72ff]/50 text-[#9b72ff]' : 'text-[#a8b4c8] hover:text-white'
            }`}
            title={soundEnabled ? 'Mute ambient audio' : 'Play ambient audio'}
          >
            {soundEnabled ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4.5 w-4.5">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <path d="M15.5 8.5a5 5 0 0 1 0 7" strokeLinecap="round" />
                <path d="M18.5 5.5a9 9 0 0 1 0 13" strokeLinecap="round" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4.5 w-4.5">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <path d="M22 9l-6 6M16 9l6 6" strokeLinecap="round" />
              </svg>
            )}
          </button>
        </div>
      </header>

      {/* Initial Hero Launch Overlay */}
      {!heroDismissed && selectedTarget === 'overview' && (
        <div className="pointer-events-none flex flex-1 items-end justify-center px-4 pb-24 sm:items-center sm:pb-10">
          <div className="solaris-glass pointer-events-auto w-full max-w-lg rounded-3xl p-6 text-center sm:p-8">
            <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#4da3ff]">
              INTERACTIVE 3D PLANETARIUM
            </p>
            <h1 className="mt-2.5 text-4xl font-semibold tracking-[0.22em] text-white sm:text-5xl">
              SOLARIS
            </h1>
            <p className="mt-2 text-sm font-medium text-[#a8b4c8] sm:text-base">
              Your universe. Your exploration.
            </p>
            <p className="mt-3 text-xs leading-relaxed text-[#a8b4c8]/85">
              Drag to orbit, pinch to zoom, or tap any planet, the Sun, or the Voyager probe to
              explore real-time planetary science.
            </p>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={() => {
                  solarisAudio.playChime('confirm');
                  onDismissHero();
                  onSelectTarget('earth');
                }}
                className="min-h-[48px] rounded-2xl bg-gradient-to-r from-[#4da3ff] to-[#6888ff] px-6 text-xs font-semibold uppercase tracking-[0.16em] text-white shadow-[0_10px_28px_rgba(77,163,255,0.35)] transition hover:brightness-110 active:scale-[0.98]"
              >
                START EXPLORING
              </button>
              <button
                type="button"
                onClick={() => {
                  solarisAudio.playChime('tap');
                  onDismissHero();
                }}
                className="min-h-[48px] rounded-2xl border border-white/15 bg-white/5 px-6 text-xs font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-white/10 active:scale-[0.98]"
              >
                DISCOVER THE SOLAR SYSTEM
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active Explore Controls (when Hero dismissed & no Planet Detail sheet covering mobile) */}
      {heroDismissed && (
        <div className="pointer-events-none mt-auto flex flex-col gap-2.5 px-4 pb-24 md:items-center md:pb-6">
          {/* Daily / Random Space Fact Banner (when in overview) */}
          {selectedTarget === 'overview' && showFactBanner && (
            <div className="solaris-glass-soft pointer-events-auto mx-auto flex w-full max-w-2xl items-center justify-between gap-3 rounded-2xl px-4 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-[#ffc857]">
                  COSMIC INSIGHT
                </p>
                <p className="mt-0.5 text-xs leading-snug text-[#a8b4c8]">
                  {DAILY_SPACE_FACTS[factIndex]}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={cycleFact}
                  className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 font-mono text-[10px] text-white hover:bg-white/10"
                >
                  Next Fact
                </button>
                <button
                  type="button"
                  onClick={() => setShowFactBanner(false)}
                  aria-label="Hide cosmic insight"
                  className="rounded-xl p-1.5 text-[#a8b4c8] hover:text-white"
                >
                  ✕
                </button>
              </div>
            </div>
          )}

          {/* Orbital Mode & Quick Jump Bar */}
          {selectedTarget === 'overview' && (
            <div className="pointer-events-auto mx-auto flex w-full max-w-4xl flex-col gap-2">
              {/* Orbital Mode Switcher */}
              <div className="flex items-center justify-center gap-1.5">
                <div className="solaris-glass-soft inline-flex rounded-xl p-1">
                  {(
                    [
                      { id: 'realistic', label: 'Realistic' },
                      { id: 'top-down', label: 'Top-Down' },
                      { id: 'simplified', label: 'Simplified' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        solarisAudio.playChime('tap');
                        onChangeOrbitalMode(m.id);
                      }}
                      className={`rounded-lg px-3 py-1.5 text-[11px] font-medium transition ${
                        orbitalMode === m.id
                          ? 'bg-[#4da3ff]/25 text-white'
                          : 'text-[#a8b4c8] hover:text-white'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quick Celestial Body Selector Strip */}
              <div className="solaris-scroll flex items-center justify-start gap-1.5 overflow-x-auto pb-1 md:flex-wrap md:justify-center md:overflow-visible">
                <QuickTargetPill
                  label="Sun"
                  dotColor="#ffc857"
                  active={false}
                  onClick={() => onSelectTarget('sun')}
                />
                {PLANET_ORDER.map((id) => {
                  const p = PLANETS.find((x) => x.id === id)!;
                  return (
                    <QuickTargetPill
                      key={id}
                      label={p.name}
                      dotColor={p.accentHex}
                      active={false}
                      onClick={() => onSelectTarget(id)}
                    />
                  );
                })}
                <QuickTargetPill
                  label="Probe"
                  dotColor="#4da3ff"
                  active={false}
                  onClick={() => onSelectTarget('spacecraft')}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Planet / Sun / Spacecraft Detail Drawer */}
      <div className="pointer-events-auto">
        <PlanetDetailSheet
          target={selectedTarget}
          favorites={favorites}
          onToggleFavorite={onToggleFavorite}
          onSelectTarget={onSelectTarget}
          onOpenCalculator={onOpenCalculator}
        />
      </div>
    </div>
  );
}

function QuickTargetPill({
  label,
  dotColor,
  active,
  onClick,
}: {
  label: string;
  dotColor: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        solarisAudio.playChime('select');
        onClick();
      }}
      className={`solaris-glass-soft flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium transition active:scale-95 ${
        active
          ? 'border-[#4da3ff]/60 bg-[#4da3ff]/20 text-white'
          : 'text-[#a8b4c8] hover:border-white/25 hover:text-white'
      }`}
    >
      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: dotColor }} />
      <span>{label}</span>
    </button>
  );
}
