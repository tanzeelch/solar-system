'use client';

import { useMemo, useState } from 'react';
import type { PlanetId } from '@/config/assets';
import { DATA_LAST_UPDATED, PLANETS, PLANET_MAP } from '@/data/planets';
import {
  LIGHT_YEAR_KM,
  computePlanetDistanceBreakdown,
  formatKilometers,
  formatLightTravelTime,
  formatLightYears,
} from '@/utils/astronomy';
import { solarisAudio } from '@/utils/audio';

interface PlanetsScreenProps {
  initialCalculatorPlanet: PlanetId;
  initialSubView: 'directory' | 'calculator';
  favorites: PlanetId[];
  onToggleFavorite: (id: PlanetId) => void;
  onInspectIn3D: (id: PlanetId) => void;
}

export default function PlanetsScreen({
  initialCalculatorPlanet,
  initialSubView,
  favorites,
  onToggleFavorite,
  onInspectIn3D,
}: PlanetsScreenProps) {
  const [subView, setSubView] = useState<'directory' | 'calculator'>(initialSubView);
  const [filter, setFilter] = useState<'All' | 'Terrestrial' | 'Gas Giant' | 'Ice Giant'>('All');
  const [search, setSearch] = useState('');

  const [calcPlanetId, setCalcPlanetId] = useState<PlanetId>(initialCalculatorPlanet);
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );

  const filteredPlanets = useMemo(() => {
    return PLANETS.filter((p) => {
      if (filter !== 'All' && p.classification !== filter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.tagline.toLowerCase().includes(q) ||
          p.classification.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [filter, search]);

  const breakdown = useMemo(() => {
    const planet = PLANET_MAP[calcPlanetId];
    const earth = PLANET_MAP.earth;
    const parsed = new Date(`${selectedDate}T12:00:00Z`);
    const validDate = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
    return computePlanetDistanceBreakdown(
      planet.name,
      planet.orbitalElements,
      earth.orbitalElements,
      validDate
    );
  }, [calcPlanetId, selectedDate]);

  const calcPlanet = PLANET_MAP[calcPlanetId];

  return (
    <section
      aria-label="Planets & Astronomical Distance Calculator"
      className="fixed inset-0 z-30 overflow-y-auto bg-[#03050d]/88 px-4 pb-28 pt-safe backdrop-blur-md solaris-scroll md:pl-28 md:pr-8 md:pb-10"
    >
      <div className="mx-auto max-w-5xl pt-3">
        {/* Screen Header & Sub-View Toggle */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#4da3ff]">
              PLANETARY ARCHIVE & TELEMETRY
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              {subView === 'directory' ? 'Worlds of the Solar System' : 'Distance & Light-Year Calculator'}
            </h1>
          </div>

          <div className="solaris-glass-soft inline-flex self-start rounded-2xl p-1">
            <button
              type="button"
              onClick={() => {
                solarisAudio.playChime('tap');
                setSubView('directory');
              }}
              className={`min-h-[40px] rounded-xl px-4 text-xs font-medium transition ${
                subView === 'directory' ? 'bg-[#4da3ff]/25 text-white' : 'text-[#a8b4c8] hover:text-white'
              }`}
            >
              All Planets
            </button>
            <button
              type="button"
              onClick={() => {
                solarisAudio.playChime('tap');
                setSubView('calculator');
              }}
              className={`min-h-[40px] rounded-xl px-4 text-xs font-medium transition ${
                subView === 'calculator'
                  ? 'bg-[#9b72ff]/25 text-white'
                  : 'text-[#a8b4c8] hover:text-white'
              }`}
            >
              Light-Year Calculator
            </button>
          </div>
        </div>

        {subView === 'directory' ? (
          <div className="mt-6 space-y-5">
            {/* Search & Classification Filter */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Mercury, Saturn, Ice Giant..."
                className="w-full rounded-2xl border border-white/12 bg-[#080e1c]/90 px-4 py-3 text-sm text-white placeholder-[#a8b4c8]/60 outline-none focus:border-[#4da3ff]/60 sm:max-w-xs"
              />
              <div className="flex flex-wrap gap-1.5">
                {(['All', 'Terrestrial', 'Gas Giant', 'Ice Giant'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      solarisAudio.playChime('tap');
                      setFilter(cat);
                    }}
                    className={`rounded-xl px-3 py-2 text-xs font-medium transition ${
                      filter === cat
                        ? 'bg-[#4da3ff]/20 text-white ring-1 ring-[#4da3ff]/40'
                        : 'border border-white/10 bg-[#080e1c]/70 text-[#a8b4c8] hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Planet Grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredPlanets.map((planet) => {
                const isFav = favorites.includes(planet.id);
                return (
                  <article
                    key={planet.id}
                    className="solaris-glass flex flex-col justify-between rounded-3xl p-5 transition hover:border-[#4da3ff]/35"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <span
                            className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/15"
                            style={{
                              background: `radial-gradient(circle at 32% 32%, ${planet.accentHex}, #080e1c 85%)`,
                            }}
                          />
                          <div>
                            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#a8b4c8]">
                              0{planet.order} · {planet.classification}
                            </p>
                            <h2 className="text-lg font-semibold text-white">{planet.name}</h2>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            solarisAudio.playChime('confirm');
                            onToggleFavorite(planet.id);
                          }}
                          aria-label={`Favorite ${planet.name}`}
                          className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                            isFav
                              ? 'border-[#ffc857]/50 bg-[#ffc857]/15 text-[#ffc857]'
                              : 'border-white/10 text-[#a8b4c8] hover:text-white'
                          }`}
                        >
                          ★
                        </button>
                      </div>

                      <p className="mt-3 text-xs leading-relaxed text-[#a8b4c8]">
                        {planet.description}
                      </p>

                      <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                        <div className="rounded-xl bg-[#080e1c]/80 p-2.5">
                          <p className="font-mono text-[9px] uppercase text-[#a8b4c8]">Diameter</p>
                          <p className="mt-0.5 font-semibold text-white">
                            {planet.diameterKm.toLocaleString()} km
                          </p>
                        </div>
                        <div className="rounded-xl bg-[#080e1c]/80 p-2.5">
                          <p className="font-mono text-[9px] uppercase text-[#a8b4c8]">From Sun</p>
                          <p className="mt-0.5 font-semibold text-white">
                            {planet.distanceFromSunAU} AU
                          </p>
                        </div>
                        <div className="rounded-xl bg-[#080e1c]/80 p-2.5">
                          <p className="font-mono text-[9px] uppercase text-[#a8b4c8]">Mean Temp</p>
                          <p className="mt-0.5 font-semibold text-white">{planet.meanTempC} °C</p>
                        </div>
                        <div className="rounded-xl bg-[#080e1c]/80 p-2.5">
                          <p className="font-mono text-[9px] uppercase text-[#a8b4c8]">Moons</p>
                          <p className="mt-0.5 font-semibold text-white">{planet.knownMoons}</p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          solarisAudio.playChime('confirm');
                          onInspectIn3D(planet.id);
                        }}
                        className="flex-1 rounded-xl bg-[#4da3ff]/20 py-2.5 text-xs font-semibold text-[#4da3ff] transition hover:bg-[#4da3ff]/30"
                      >
                        Explore in 3D
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          solarisAudio.playChime('tap');
                          setCalcPlanetId(planet.id);
                          setSubView('calculator');
                        }}
                        className="rounded-xl border border-white/12 bg-white/5 px-3.5 py-2.5 text-xs font-medium text-[#a8b4c8] hover:text-white"
                      >
                        Distance
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        ) : (
          /* Dedicated Astronomical Distance & Light-Year Calculator */
          <div className="mt-6 space-y-5">
            {/* Educational Definition Banner */}
            <div className="rounded-3xl border border-[#ffc857]/35 bg-[#ffc857]/10 p-4 sm:p-5">
              <p className="font-mono text-xs font-semibold tracking-[0.14em] text-[#ffc857]">
                A LIGHT-YEAR IS THE DISTANCE LIGHT TRAVELS IN ONE YEAR, NOT A UNIT OF TIME.
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#a8b4c8]">
                1 light-year = {LIGHT_YEAR_KM.toLocaleString('en-US')} km · Formula:{' '}
                <span className="font-mono text-white">
                  Light-years = Distance (km) / 9,460,730,472,580.8
                </span>
              </p>
            </div>

            {/* Planet & Date Controls */}
            <div className="solaris-glass grid grid-cols-1 gap-4 rounded-3xl p-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="calc-planet-select"
                  className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#a8b4c8]"
                >
                  Target Planet
                </label>
                <select
                  id="calc-planet-select"
                  value={calcPlanetId}
                  onChange={(e) => {
                    solarisAudio.playChime('select');
                    setCalcPlanetId(e.target.value as PlanetId);
                  }}
                  className="mt-2 w-full rounded-2xl border border-white/15 bg-[#080e1c] px-4 py-3 text-sm font-medium text-white outline-none focus:border-[#4da3ff]"
                >
                  {PLANETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.classification})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="calc-date-input"
                  className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#a8b4c8]"
                >
                  Observation Date (Keplerian Orbital Position)
                </label>
                <input
                  id="calc-date-input"
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="mt-2 w-full rounded-2xl border border-white/15 bg-[#080e1c] px-4 py-3 font-mono text-sm text-white outline-none focus:border-[#4da3ff]"
                />
              </div>
            </div>

            {/* Distinct Sun vs Earth Distance Cards */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* DISTANCE FROM SUN */}
              <div className="solaris-glass rounded-3xl p-5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#ffc857]">
                    DISTANCE FROM SUN
                  </span>
                  <span className="rounded-full bg-[#ffc857]/15 px-2.5 py-0.5 font-mono text-[10px] text-[#ffc857]">
                    Heliocentric
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  <CalcRow
                    label={`Instantaneous (${breakdown.dateISO})`}
                    value={formatKilometers(breakdown.sunDistanceKm)}
                  />
                  <CalcRow
                    label="Average Semi-Major Axis"
                    value={`${formatKilometers(breakdown.averageSunDistanceKm)} (${breakdown.averageSunDistanceAU.toFixed(3)} AU)`}
                  />
                  <CalcRow
                    label="Astronomical Units"
                    value={`${breakdown.sunDistanceAU.toFixed(4)} AU`}
                  />
                  <CalcRow
                    label="Light-Years"
                    value={formatLightYears(breakdown.sunDistanceLightYears)}
                  />
                  <CalcRow
                    label="Light Travel Time (Sun → Planet)"
                    value={formatLightTravelTime(breakdown.sunLightTimeSeconds)}
                  />
                </div>
              </div>

              {/* DISTANCE FROM EARTH */}
              <div className="solaris-glass rounded-3xl p-5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#4da3ff]">
                    DISTANCE FROM EARTH
                  </span>
                  <span className="rounded-full bg-[#4da3ff]/15 px-2.5 py-0.5 font-mono text-[10px] text-[#4da3ff]">
                    Geocentric Estimate
                  </span>
                </div>

                {calcPlanetId === 'earth' ? (
                  <div className="mt-4 rounded-2xl border border-white/10 bg-[#080e1c]/80 p-4 text-xs leading-relaxed text-[#a8b4c8]">
                    Earth is the observation origin (0 km / 0 ly). Select any other planet to
                    compare its instantaneous Earth-to-planet separation against its Sun-to-planet
                    orbital radius.
                  </div>
                ) : (
                  <div className="mt-4 space-y-3">
                    <CalcRow
                      label={`Estimated Separation (${breakdown.dateISO})`}
                      value={formatKilometers(breakdown.earthDistanceKm)}
                    />
                    <CalcRow
                      label="Orbital Range (Closest → Farthest)"
                      value={`${formatKilometers(breakdown.minEarthDistanceKm)} → ${formatKilometers(
                        breakdown.maxEarthDistanceKm
                      )}`}
                    />
                    <CalcRow
                      label="Astronomical Units"
                      value={`${breakdown.earthDistanceAU.toFixed(4)} AU`}
                    />
                    <CalcRow
                      label="Light-Years"
                      value={formatLightYears(breakdown.earthDistanceLightYears)}
                    />
                    <CalcRow
                      label="Light Travel Time (Earth ↔ Planet)"
                      value={formatLightTravelTime(breakdown.earthLightTimeSeconds)}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Scientific Note on Approximation */}
            <div className="solaris-glass-soft rounded-2xl p-4 text-xs leading-relaxed text-[#a8b4c8]">
              <strong className="text-white">Orbital Approximation Note:</strong> Instantaneous
              distances for <span className="text-white">{calcPlanet.name}</span> are computed from
              JPL J2000 mean Keplerian orbital elements for <span className="font-mono">{breakdown.dateISO}</span>{' '}
              (typical accuracy ~1–2% without multi-body perturbations). Sun-to-planet distance
              measures the heliocentric orbital radius, whereas Earth-to-planet distance depends on
              both planets&apos; relative orbital positions on the selected date. Last verified:{' '}
              {DATA_LAST_UPDATED}.
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function CalcRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 rounded-2xl border border-white/8 bg-[#080e1c]/75 px-3.5 py-2.5">
      <span className="text-xs text-[#a8b4c8]">{label}</span>
      <span className="text-right font-mono text-xs font-semibold text-white sm:text-sm">
        {value}
      </span>
    </div>
  );
}
