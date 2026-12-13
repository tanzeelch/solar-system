'use client';

import { useEffect, useMemo, useRef } from 'react';
import { PLANET_ORDER, type PlanetId } from '@/config/assets';
import { DATA_LAST_UPDATED, PLANET_MAP, SUN_DATA } from '@/data/planets';
import {
  LUNA_DIAMETER_KM,
  MINOR_MOON_COUNTS,
  MOON_MAP,
  MOONS_BY_PLANET,
} from '@/data/moons';
import type { InspectTarget } from '@/components/three/SolarisCanvas';
import {
  computePlanetDistanceBreakdown,
  formatKilometers,
  formatLightTravelTime,
} from '@/utils/astronomy';
import { solarisAudio } from '@/utils/audio';

interface PlanetDetailSheetProps {
  target: InspectTarget;
  favorites: PlanetId[];
  onToggleFavorite: (id: PlanetId) => void;
  onSelectTarget: (target: InspectTarget) => void;
  onOpenCalculator: (id: PlanetId) => void;
}

const FACT_THEME_BY_PLANET: Record<
  PlanetId,
  { bg: string; border: string; title: string; text: string; panelBg: string; panelBorder: string; glow: string }
> = {
  mercury: {
    bg: 'rgba(156, 163, 175, 0.14)',
    border: 'rgba(156, 163, 175, 0.34)',
    title: '#cbd5e1',
    text: '#e2e8f0',
    panelBg: 'linear-gradient(155deg, rgba(64, 70, 80, 0.74) 0%, rgba(24, 28, 36, 0.88) 100%)',
    panelBorder: 'rgba(156, 163, 175, 0.38)',
    glow: '0 20px 54px rgba(156, 163, 175, 0.16)',
  },
  venus: {
    bg: 'rgba(232, 197, 123, 0.15)',
    border: 'rgba(232, 197, 123, 0.38)',
    title: '#f0d494',
    text: '#f5ecd4',
    panelBg: 'linear-gradient(155deg, rgba(96, 74, 34, 0.72) 0%, rgba(36, 28, 12, 0.88) 100%)',
    panelBorder: 'rgba(232, 197, 123, 0.42)',
    glow: '0 20px 54px rgba(232, 197, 123, 0.18)',
  },
  earth: {
    bg: 'rgba(52, 211, 153, 0.14)',
    border: 'rgba(52, 211, 153, 0.4)',
    title: '#34d399',
    text: '#d1fae5',
    panelBg: 'linear-gradient(155deg, rgba(16, 82, 58, 0.74) 0%, rgba(7, 34, 26, 0.88) 100%)',
    panelBorder: 'rgba(52, 211, 153, 0.45)',
    glow: '0 20px 54px rgba(52, 211, 153, 0.2)',
  },
  mars: {
    bg: 'rgba(249, 115, 22, 0.15)',
    border: 'rgba(249, 115, 22, 0.4)',
    title: '#fb923c',
    text: '#ffedd5',
    panelBg: 'linear-gradient(155deg, rgba(102, 44, 16, 0.74) 0%, rgba(38, 16, 8, 0.88) 100%)',
    panelBorder: 'rgba(249, 115, 22, 0.44)',
    glow: '0 20px 54px rgba(249, 115, 22, 0.2)',
  },
  jupiter: {
    bg: 'rgba(216, 154, 102, 0.15)',
    border: 'rgba(216, 154, 102, 0.4)',
    title: '#e2ad7f',
    text: '#f6e8da',
    panelBg: 'linear-gradient(155deg, rgba(92, 58, 34, 0.74) 0%, rgba(34, 22, 12, 0.88) 100%)',
    panelBorder: 'rgba(216, 154, 102, 0.42)',
    glow: '0 20px 54px rgba(216, 154, 102, 0.18)',
  },
  saturn: {
    bg: 'rgba(231, 207, 147, 0.15)',
    border: 'rgba(231, 207, 147, 0.4)',
    title: '#ead29b',
    text: '#f7efd9',
    panelBg: 'linear-gradient(155deg, rgba(94, 78, 42, 0.74) 0%, rgba(34, 28, 14, 0.88) 100%)',
    panelBorder: 'rgba(231, 207, 147, 0.42)',
    glow: '0 20px 54px rgba(231, 207, 147, 0.18)',
  },
  uranus: {
    bg: 'rgba(120, 213, 230, 0.14)',
    border: 'rgba(120, 213, 230, 0.38)',
    title: '#89dceb',
    text: '#e0f7fb',
    panelBg: 'linear-gradient(155deg, rgba(24, 78, 92, 0.74) 0%, rgba(10, 32, 40, 0.88) 100%)',
    panelBorder: 'rgba(120, 213, 230, 0.42)',
    glow: '0 20px 54px rgba(120, 213, 230, 0.18)',
  },
  neptune: {
    bg: 'rgba(79, 126, 255, 0.16)',
    border: 'rgba(79, 126, 255, 0.42)',
    title: '#6c97ff',
    text: '#dde6ff',
    panelBg: 'linear-gradient(155deg, rgba(22, 44, 108, 0.74) 0%, rgba(10, 18, 48, 0.88) 100%)',
    panelBorder: 'rgba(79, 126, 255, 0.44)',
    glow: '0 20px 54px rgba(79, 126, 255, 0.2)',
  },
};

export default function PlanetDetailSheet({
  target,
  favorites,
  onToggleFavorite,
  onSelectTarget,
  onOpenCalculator,
}: PlanetDetailSheetProps) {
  const now = useMemo(() => new Date(), []);
  const panelRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (panelRef.current) {
      panelRef.current.scrollTop = 0;
    }
  }, [target]);

  if (target === 'overview') return null;

  if (target === 'sun') {
    return (
      <aside
        aria-label="Sun Telemetry"
        className="solaris-glass solaris-scroll fixed inset-x-3 bottom-20 z-30 max-h-[54vh] overflow-y-auto rounded-3xl p-5 md:inset-x-auto md:bottom-6 md:right-6 md:top-20 md:max-h-none md:w-[390px]"
        style={{
          background: 'linear-gradient(155deg, rgba(102, 72, 16, 0.76) 0%, rgba(36, 24, 6, 0.88) 100%)',
          borderColor: 'rgba(255, 200, 87, 0.44)',
          boxShadow: '0 20px 54px rgba(255, 200, 87, 0.2)',
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ffc857]/15 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#ffc857]">
              {SUN_DATA.classification}
            </span>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">
              {SUN_DATA.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              solarisAudio.playChime('tap');
              onSelectTarget('overview');
            }}
            className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-[#a8b4c8] hover:bg-white/10 hover:text-white"
          >
            Back to System
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[#a8b4c8]">{SUN_DATA.description}</p>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <MetricCard label="Diameter" value={`${SUN_DATA.diameterKm.toLocaleString()} km`} />
          <MetricCard label="Mass" value={SUN_DATA.massKg} />
          <MetricCard label="Surface Temp" value={`${SUN_DATA.photosphereTempC.toLocaleString()} °C`} />
          <MetricCard label="Core Temp" value={SUN_DATA.coreTempC} />
          <MetricCard label="Gravity" value={`${SUN_DATA.surfaceGravityMs2} m/s²`} />
          <MetricCard label="Age" value={`${SUN_DATA.ageBillionYears} B yrs`} />
        </div>

        <div className="mt-5">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#ffc857]">
            Solar Facts
          </h3>
          <ul className="mt-2.5 space-y-2">
            {SUN_DATA.facts.map((fact, idx) => (
              <li
                key={idx}
                className="rounded-2xl border p-3 text-xs leading-relaxed"
                style={{
                  backgroundColor: 'rgba(255, 200, 87, 0.12)',
                  borderColor: 'rgba(255, 200, 87, 0.38)',
                  color: '#fef3c7',
                }}
              >
                {fact}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    );
  }

  if (target === 'spacecraft') {
    return (
      <aside
        aria-label="Spacecraft Telemetry"
        className="solaris-glass solaris-scroll fixed inset-x-3 bottom-20 z-30 max-h-[50vh] overflow-y-auto rounded-3xl p-5 md:inset-x-auto md:bottom-6 md:right-6 md:top-20 md:max-h-none md:w-[370px]"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#4da3ff]/15 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#4da3ff]">
              ACTIVE INTERPLANETARY PROBE
            </span>
            <h2 className="mt-2 text-xl font-semibold text-white">Solaris Voyager</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              solarisAudio.playChime('tap');
              onSelectTarget('overview');
            }}
            className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-[#a8b4c8] hover:bg-white/10 hover:text-white"
          >
            Back to System
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[#a8b4c8]">
          Cruising along a heliocentric transfer trajectory powered by a xenon-ion thruster, mapping
          planetary magnetospheres and orbital geometry.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <MetricCard label="Propulsion" value="Xenon-Ion" />
          <MetricCard label="Trajectory" value="Heliocentric Cruise" />
          <MetricCard label="Model Source" value="Blender GLB" />
          <MetricCard label="Status" value="Nominal" />
        </div>
      </aside>
    );
  }

  if (target.startsWith('moon:')) {
    const moonId = target.slice(5);
    const moon = MOON_MAP[moonId];
    if (!moon) return null;
    const host = PLANET_MAP[moon.parentPlanet];
    const siblings = MOONS_BY_PLANET[moon.parentPlanet];
    const mIdx = siblings.findIndex((m) => m.id === moon.id);
    const prevMoon = siblings[(mIdx - 1 + siblings.length) % siblings.length];
    const nextMoon = siblings[(mIdx + 1) % siblings.length];
    const pctOfHost = ((moon.diameterKm / host.diameterKm) * 100).toFixed(
      moon.diameterKm / host.diameterKm < 0.01 ? 3 : 2
    );
    const pctOfLuna = ((moon.diameterKm / LUNA_DIAMETER_KM) * 100).toFixed(1);
    const isRetro = moon.orbitalPeriodDays < 0;

    return (
      <aside
        ref={panelRef}
        key={target}
        aria-label={`${moon.name} Telemetry`}
        className="solaris-glass solaris-scroll fixed inset-x-3 bottom-20 z-30 max-h-[55vh] overflow-y-auto rounded-3xl p-4 sm:p-5 md:inset-x-auto md:bottom-6 md:right-6 md:top-20 md:max-h-none md:w-[400px]"
        style={{
          background:
            moon.id === 'luna'
              ? 'linear-gradient(155deg, rgba(70, 78, 92, 0.78) 0%, rgba(24, 28, 36, 0.9) 100%)'
              : `linear-gradient(155deg, ${moon.colorHex}33 0%, rgba(12, 18, 30, 0.9) 100%)`,
          borderColor:
            moon.id === 'luna' ? 'rgba(203, 213, 225, 0.4)' : `${moon.colorHex}66`,
          boxShadow:
            moon.id === 'luna'
              ? '0 20px 54px rgba(148, 163, 184, 0.18)'
              : `0 20px 54px ${moon.colorHex}26`,
        }}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.16em]"
              style={{ backgroundColor: `${moon.colorHex}26`, color: moon.colorHex }}
            >
              MOON OF {host.name.toUpperCase()}
              {isRetro ? ' · RETROGRADE' : ''}
            </span>
            <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-white">
              {moon.name}
            </h2>
            <p className="text-xs text-[#a8b4c8]">{moon.tagline}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              solarisAudio.playChime('tap');
              onSelectTarget(host.id);
            }}
            className="shrink-0 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-[#a8b4c8] transition hover:bg-white/10 hover:text-white"
          >
            ← {host.name}
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[#a8b4c8]">{moon.description}</p>

        {siblings.length > 1 && (
          <div className="mt-3.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                solarisAudio.playChime('select');
                onSelectTarget(`moon:${prevMoon.id}`);
              }}
              className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-[#080e1c]/70 px-3 text-xs font-medium text-[#a8b4c8] transition hover:border-[#4da3ff]/40 hover:text-white"
            >
              <span>←</span>
              <span className="truncate">{prevMoon.name}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                solarisAudio.playChime('select');
                onSelectTarget(`moon:${nextMoon.id}`);
              }}
              className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-[#080e1c]/70 px-3 text-xs font-medium text-[#a8b4c8] transition hover:border-[#4da3ff]/40 hover:text-white"
            >
              <span className="truncate">{nextMoon.name}</span>
              <span>→</span>
            </button>
          </div>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <MetricCard
            label="Diameter"
            value={`${moon.diameterKm.toLocaleString()} km`}
            sub={`${pctOfHost}% of ${host.name}`}
          />
          <MetricCard
            label="vs Earth’s Moon"
            value={`${pctOfLuna}%`}
            sub={moon.diameterKm > LUNA_DIAMETER_KM ? 'Larger than Luna' : 'Smaller than Luna'}
          />
          <MetricCard
            label="Mean Orbit"
            value={`${moon.semiMajorAxisKm.toLocaleString()} km`}
          />
          <MetricCard
            label="Orbital Period"
            value={`${Math.abs(moon.orbitalPeriodDays)} days`}
            sub={isRetro ? 'Retrograde (backward)' : 'Prograde'}
          />
          <MetricCard
            label="Inclination"
            value={`${moon.inclinationDeg}°`}
          />
          <MetricCard
            label="Eccentricity"
            value={moon.eccentricity.toFixed(moon.eccentricity < 0.01 ? 4 : 3)}
            sub={moon.irregular ? 'Irregular body' : 'Hydrostatic sphere'}
          />
        </div>

        <div className="mt-4">
          <h3
            className="font-mono text-[11px] uppercase tracking-[0.18em]"
            style={{ color: moon.id === 'luna' ? '#cbd5e1' : moon.colorHex }}
          >
            Moon Highlights
          </h3>
          <ul className="mt-2 space-y-2">
            {moon.facts.map((fact, idx) => (
              <li
                key={idx}
                className="rounded-2xl border p-3 text-xs leading-relaxed"
                style={{
                  backgroundColor:
                    moon.id === 'luna' ? 'rgba(148, 163, 184, 0.14)' : `${moon.colorHex}1f`,
                  borderColor:
                    moon.id === 'luna' ? 'rgba(203, 213, 225, 0.36)' : `${moon.colorHex}55`,
                  color: moon.id === 'luna' ? '#e2e8f0' : '#f1f5f9',
                }}
              >
                {fact}
              </li>
            ))}
          </ul>
        </div>

        <button
          type="button"
          onClick={() => {
            solarisAudio.playChime('tap');
            onSelectTarget('overview');
          }}
          className="mt-4 w-full rounded-xl border border-white/12 bg-white/5 py-2.5 text-xs font-medium text-[#a8b4c8] transition hover:bg-white/10 hover:text-white"
        >
          Back to Solar System
        </button>
      </aside>
    );
  }

  const planet = PLANET_MAP[target as PlanetId];
  if (!planet) return null;

  const hostMoons = MOONS_BY_PLANET[planet.id];
  const minorMoonCount = MINOR_MOON_COUNTS[planet.id];

  const earth = PLANET_MAP.earth;
  const dist = computePlanetDistanceBreakdown(planet.name, planet.orbitalElements, earth.orbitalElements, now);

  const currentIndex = PLANET_ORDER.indexOf(planet.id);
  const prevId = PLANET_ORDER[(currentIndex - 1 + PLANET_ORDER.length) % PLANET_ORDER.length];
  const nextId = PLANET_ORDER[(currentIndex + 1) % PLANET_ORDER.length];
  const isFav = favorites.includes(planet.id);

  const planetTheme = FACT_THEME_BY_PLANET[planet.id];

  return (
    <aside
      ref={panelRef}
      key={target}
      aria-label={`${planet.name} Scientific Inspector`}
      className="solaris-glass solaris-scroll fixed inset-x-3 bottom-20 z-30 max-h-[55vh] overflow-y-auto rounded-3xl p-4 sm:p-5 md:inset-x-auto md:bottom-6 md:right-6 md:top-20 md:max-h-none md:w-[410px]"
      style={{
        background: planetTheme.panelBg,
        borderColor: planetTheme.panelBorder,
        boxShadow: planetTheme.glow,
      }}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.16em]"
              style={{
                backgroundColor: planetTheme.bg,
                color: planetTheme.title,
                border: `1px solid ${planetTheme.border}`,
              }}
            >
              0{planet.order} · {planet.classification}
            </span>
          </div>
          <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-white">
            {planet.name}
          </h2>
          <p className="text-xs text-[#a8b4c8]">{planet.tagline}</p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              solarisAudio.playChime('confirm');
              onToggleFavorite(planet.id);
            }}
            aria-label={isFav ? `Remove ${planet.name} from favorites` : `Save ${planet.name} to favorites`}
            className={`flex h-10 w-10 items-center justify-center rounded-xl border transition ${
              isFav
                ? 'border-[#ffc857]/50 bg-[#ffc857]/15 text-[#ffc857]'
                : 'border-white/12 bg-white/5 text-[#a8b4c8] hover:text-white'
            }`}
          >
            <svg viewBox="0 0 24 24" fill={isFav ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.8} className="h-4.5 w-4.5">
              <path d="M12 20.5l-1.35-1.23C5.8 14.9 2.5 11.9 2.5 8.2 2.5 5.3 4.8 3 7.7 3c1.7 0 3.3.8 4.3 2.1C13 3.8 14.6 3 16.3 3 19.2 3 21.5 5.3 21.5 8.2c0 3.7-3.3 6.7-8.15 11.08L12 20.5z" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => {
              solarisAudio.playChime('tap');
              onSelectTarget('overview');
            }}
            className="h-10 rounded-xl border border-white/12 bg-white/5 px-3 text-xs font-medium text-[#a8b4c8] transition hover:bg-white/10 hover:text-white"
          >
            Back to Solar System
          </button>
        </div>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-[#a8b4c8]">{planet.description}</p>

      {planet.id === 'earth' && (
        <div
          className="relative mt-3 overflow-hidden rounded-2xl border border-[#ffb3d1]/70 bg-gradient-to-r from-[#ffd6e7] via-[#ffe4ef] to-[#ffd1e4] px-4 py-2.5 text-center shadow-[0_6px_20px_rgba(255,158,199,0.22)]"
        >
          {/* Decorative pink & white sprinkles */}
          <span aria-hidden="true" className="pointer-events-none absolute left-3 top-2 h-1 w-2.5 rotate-12 rounded-full bg-white/90" />
          <span aria-hidden="true" className="pointer-events-none absolute left-8 bottom-2 h-1 w-2 -rotate-24 rounded-full bg-[#ff5c9e]/75" />
          <span aria-hidden="true" className="pointer-events-none absolute left-14 top-1.5 h-1.5 w-1.5 rounded-full bg-[#ff85b8]/80" />
          <span aria-hidden="true" className="pointer-events-none absolute right-4 top-2 h-1 w-2.5 -rotate-12 rounded-full bg-[#ff5c9e]/70" />
          <span aria-hidden="true" className="pointer-events-none absolute right-10 bottom-1.5 h-1 w-2.5 rotate-24 rounded-full bg-white/90" />
          <span aria-hidden="true" className="pointer-events-none absolute right-16 top-2.5 h-1.5 w-1.5 rounded-full bg-white/85" />
          <span aria-hidden="true" className="pointer-events-none absolute left-1/4 bottom-1 h-1 w-2 rotate-6 rounded-full bg-[#ff70ab]/75" />
          <span aria-hidden="true" className="pointer-events-none absolute right-1/4 top-1 h-1 w-2 -rotate-6 rounded-full bg-[#ff85b8]/70" />
          <p className="relative z-10 text-xs font-semibold tracking-wide text-[#8b1e4d] sm:text-sm">
            My Cutie Lives here too 🌹
          </p>
        </div>
      )}

      {/* Previous / Next Planet Navigation */}
      <div className="mt-3.5 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            solarisAudio.playChime('select');
            onSelectTarget(prevId);
          }}
          className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-[#080e1c]/70 px-3 text-xs font-medium text-[#a8b4c8] transition hover:border-[#4da3ff]/40 hover:text-white"
        >
          <span>←</span>
          <span>Previous: {PLANET_MAP[prevId].name}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            solarisAudio.playChime('select');
            onSelectTarget(nextId);
          }}
          className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-[#080e1c]/70 px-3 text-xs font-medium text-[#a8b4c8] transition hover:border-[#4da3ff]/40 hover:text-white"
        >
          <span>Next: {PLANET_MAP[nextId].name}</span>
          <span>→</span>
        </button>
      </div>

      {/* Physical Measurements */}
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <MetricCard label="Diameter" value={`${planet.diameterKm.toLocaleString()} km`} />
        <MetricCard label="Mass" value={planet.massKg} sub={`${planet.massEarthRatio} × Earth`} />
        <MetricCard label="Surface Gravity" value={`${planet.gravityMs2} m/s²`} />
        <MetricCard label="Mean Temp" value={`${planet.meanTempC} °C`} sub={planet.tempRangeC} />
        <MetricCard label="Length of Day" value={planet.lengthOfDayLabel} />
        <MetricCard label="Orbital Period" value={planet.orbitalPeriodLabel} />
        <MetricCard
          label="Avg Distance from Sun"
          value={`${planet.distanceFromSunAU} AU`}
          sub={formatKilometers(planet.distanceFromSunKm)}
        />
        <MetricCard
          label={planet.id === 'earth' ? 'Distance from Earth' : 'Est. Distance from Earth'}
          value={planet.id === 'earth' ? '0 km (Home)' : `${dist.earthDistanceAU.toFixed(3)} AU`}
          sub={
            planet.id === 'earth'
              ? 'Reference frame'
              : `${formatKilometers(dist.earthDistanceKm)} · Light: ${formatLightTravelTime(
                  dist.earthLightTimeSeconds
                )}`
          }
        />
      </div>

      {/* Moons & Calculator Link */}
      <div className="mt-3 rounded-2xl border border-white/10 bg-[#080e1c]/80 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#a8b4c8]">
              Confirmed Moons
            </p>
            <p className="mt-0.5 text-sm font-semibold text-white">
              {planet.knownMoons}{' '}
              <span className="text-xs font-normal text-[#a8b4c8]">· {planet.moonNote}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              solarisAudio.playChime('confirm');
              onOpenCalculator(planet.id);
            }}
            className="shrink-0 rounded-xl bg-[#4da3ff]/20 px-3 py-2 text-[11px] font-medium text-[#4da3ff] transition hover:bg-[#4da3ff]/30"
          >
            Light-Year Calc
          </button>
        </div>

        {hostMoons.length > 0 && (
          <div className="mt-3">
            <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#a8b4c8]/80">
              Tap a moon to inspect in 3D
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {hostMoons.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    solarisAudio.playChime('select');
                    onSelectTarget(`moon:${m.id}`);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-white transition hover:border-[#4da3ff]/50 hover:bg-[#4da3ff]/15"
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: m.colorHex }}
                  />
                  <span>{m.name}</span>
                  <span className="font-mono text-[9px] text-[#a8b4c8]">
                    {m.diameterKm >= 1000 ? `${Math.round(m.diameterKm)}km` : `${m.diameterKm}km`}
                  </span>
                </button>
              ))}
            </div>
            {minorMoonCount > 0 && (
              <p className="mt-2 text-[10.5px] text-[#a8b4c8]/75">
                + {minorMoonCount} additional minor & irregular confirmed moons rendered in orbit.
              </p>
            )}
          </div>
        )}

        <p className="mt-2 font-mono text-[10px] text-[#a8b4c8]/70">
          Dataset updated: {DATA_LAST_UPDATED}
        </p>
      </div>

      {/* Atmosphere & Surface */}
      <div className="mt-4 space-y-3">
        <div>
          <h3 className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#4da3ff]">
            Atmospheric Composition
          </h3>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {planet.atmosphereComposition.map((gas) => (
              <div
                key={gas.formula}
                className="rounded-xl border border-white/10 bg-[#080e1c]/75 px-2.5 py-1.5 text-xs"
              >
                <span className="font-mono font-semibold text-white">{gas.formula}</span>{' '}
                <span className="text-[#a8b4c8]">{gas.name}</span>{' '}
                <span className="font-mono text-[#4da3ff]">{gas.percentage}</span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h3 className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#9b72ff]">
            Surface & Interior Conditions
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[#a8b4c8]">
            {planet.surfaceConditions}
          </p>
        </div>

        <div>
          <h3
            className="font-mono text-[11px] uppercase tracking-[0.18em]"
            style={{ color: FACT_THEME_BY_PLANET[planet.id].title }}
          >
            Scientific Highlights
          </h3>
          <ul className="mt-2 space-y-2">
            {planet.scientificFacts.map((fact, idx) => {
              const theme = FACT_THEME_BY_PLANET[planet.id];
              return (
                <li
                  key={idx}
                  className="rounded-2xl border p-3 text-xs leading-relaxed"
                  style={{
                    backgroundColor: theme.bg,
                    borderColor: theme.border,
                    color: theme.text,
                  }}
                >
                  {fact}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </aside>
  );
}

function MetricCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#080e1c]/75 p-3">
      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#a8b4c8]">{label}</p>
      <p className="mt-1 text-sm font-semibold text-white">{value}</p>
      {sub && <p className="mt-0.5 text-[11px] text-[#a8b4c8]/80">{sub}</p>}
    </div>
  );
}
