'use client';

import { useState } from 'react';
import type { PlanetId } from '@/config/assets';
import { PLANETS, PLANET_MAP } from '@/data/planets';
import { formatKilometers } from '@/utils/astronomy';
import { solarisAudio } from '@/utils/audio';

export default function CompareScreen() {
  const [leftId, setLeftId] = useState<PlanetId>('earth');
  const [rightId, setRightId] = useState<PlanetId>('jupiter');

  const left = PLANET_MAP[leftId];
  const right = PLANET_MAP[rightId];

  const maxDiameter = Math.max(left.diameterKm, right.diameterKm);
  const leftSizePct = Math.max(12, Math.round((left.diameterKm / maxDiameter) * 100));
  const rightSizePct = Math.max(12, Math.round((right.diameterKm / maxDiameter) * 100));

  const swapPlanets = () => {
    solarisAudio.playChime('tap');
    setLeftId(rightId);
    setRightId(leftId);
  };

  return (
    <section
      aria-label="Planet Comparison"
      className="fixed inset-0 z-30 overflow-y-auto bg-[#03050d]/88 px-4 pb-28 pt-safe backdrop-blur-md solaris-scroll md:pl-28 md:pr-8 md:pb-10"
    >
      <div className="mx-auto max-w-4xl pt-3">
        <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#4da3ff]">
          COMPARATIVE PLANETOLOGY
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
          Compare Two Worlds
        </h1>

        {/* Dual Selectors */}
        <div className="solaris-glass mt-5 grid grid-cols-1 items-center gap-3 rounded-3xl p-4 sm:grid-cols-[1fr_auto_1fr]">
          <div>
            <label
              htmlFor="compare-left"
              className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[#a8b4c8]"
            >
              Planet A
            </label>
            <select
              id="compare-left"
              value={leftId}
              onChange={(e) => {
                solarisAudio.playChime('select');
                setLeftId(e.target.value as PlanetId);
              }}
              className="mt-1.5 w-full rounded-2xl border border-white/15 bg-[#080e1c] px-4 py-3 text-sm font-medium text-white outline-none focus:border-[#4da3ff]"
            >
              {PLANETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={swapPlanets}
            aria-label="Swap compared planets"
            className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl border border-white/12 bg-white/5 text-sm text-white transition hover:bg-white/10"
          >
            ⇄
          </button>

          <div>
            <label
              htmlFor="compare-right"
              className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[#a8b4c8]"
            >
              Planet B
            </label>
            <select
              id="compare-right"
              value={rightId}
              onChange={(e) => {
                solarisAudio.playChime('select');
                setRightId(e.target.value as PlanetId);
              }}
              className="mt-1.5 w-full rounded-2xl border border-white/15 bg-[#080e1c] px-4 py-3 text-sm font-medium text-white outline-none focus:border-[#9b72ff]"
            >
              {PLANETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Visual Relative Diameter Stage */}
        <div className="solaris-glass mt-5 rounded-3xl p-6">
          <p className="text-center font-mono text-[10px] uppercase tracking-[0.2em] text-[#a8b4c8]">
            TRUE RELATIVE DIAMETER RATIO ({(Math.max(left.diameterKm, right.diameterKm) / Math.min(left.diameterKm, right.diameterKm)).toFixed(2)}×)
          </p>
          <div className="mt-5 grid grid-cols-2 items-center gap-4">
            <div className="flex flex-col items-center">
              <div className="flex h-36 w-full items-center justify-center">
                <div
                  className="rounded-full shadow-[0_0_28px_rgba(77,163,255,0.22)] transition-all duration-500"
                  style={{
                    width: `${leftSizePct * 1.2}px`,
                    height: `${leftSizePct * 1.2}px`,
                    background: `radial-gradient(circle at 32% 32%, ${left.accentHex}, #080e1c 88%)`,
                  }}
                />
              </div>
              <p className="mt-2 text-sm font-semibold text-white">{left.name}</p>
              <p className="font-mono text-xs text-[#a8b4c8]">
                {left.diameterKm.toLocaleString()} km
              </p>
            </div>

            <div className="flex flex-col items-center">
              <div className="flex h-36 w-full items-center justify-center">
                <div
                  className="rounded-full shadow-[0_0_28px_rgba(155,114,255,0.22)] transition-all duration-500"
                  style={{
                    width: `${rightSizePct * 1.2}px`,
                    height: `${rightSizePct * 1.2}px`,
                    background: `radial-gradient(circle at 32% 32%, ${right.accentHex}, #080e1c 88%)`,
                  }}
                />
              </div>
              <p className="mt-2 text-sm font-semibold text-white">{right.name}</p>
              <p className="font-mono text-xs text-[#a8b4c8]">
                {right.diameterKm.toLocaleString()} km
              </p>
            </div>
          </div>
        </div>

        {/* Comparison Table */}
        <div className="mt-5 space-y-2.5">
          <CompareRow
            label="Diameter"
            leftVal={`${left.diameterKm.toLocaleString()} km`}
            rightVal={`${right.diameterKm.toLocaleString()} km`}
            leftRatio={left.diameterKm / Math.max(left.diameterKm, right.diameterKm)}
            rightRatio={right.diameterKm / Math.max(left.diameterKm, right.diameterKm)}
          />
          <CompareRow
            label="Mass (Earth = 1)"
            leftVal={`${left.massEarthRatio} M⊕ (${left.massKg})`}
            rightVal={`${right.massEarthRatio} M⊕ (${right.massKg})`}
            leftRatio={Math.log10(left.massEarthRatio + 1) / Math.log10(Math.max(left.massEarthRatio, right.massEarthRatio) + 1)}
            rightRatio={Math.log10(right.massEarthRatio + 1) / Math.log10(Math.max(left.massEarthRatio, right.massEarthRatio) + 1)}
          />
          <CompareRow
            label="Surface Gravity"
            leftVal={`${left.gravityMs2} m/s²`}
            rightVal={`${right.gravityMs2} m/s²`}
            leftRatio={left.gravityMs2 / Math.max(left.gravityMs2, right.gravityMs2)}
            rightRatio={right.gravityMs2 / Math.max(left.gravityMs2, right.gravityMs2)}
          />
          <CompareRow
            label="Mean Temperature"
            leftVal={`${left.meanTempC} °C`}
            rightVal={`${right.meanTempC} °C`}
            leftRatio={(left.meanTempC + 250) / 750}
            rightRatio={(right.meanTempC + 250) / 750}
          />
          <CompareRow
            label="Orbital Period"
            leftVal={left.orbitalPeriodLabel}
            rightVal={right.orbitalPeriodLabel}
            leftRatio={left.orbitalPeriodDays / Math.max(left.orbitalPeriodDays, right.orbitalPeriodDays)}
            rightRatio={right.orbitalPeriodDays / Math.max(left.orbitalPeriodDays, right.orbitalPeriodDays)}
          />
          <CompareRow
            label="Distance from Sun"
            leftVal={`${left.distanceFromSunAU} AU (${formatKilometers(left.distanceFromSunKm)})`}
            rightVal={`${right.distanceFromSunAU} AU (${formatKilometers(right.distanceFromSunKm)})`}
            leftRatio={left.distanceFromSunAU / Math.max(left.distanceFromSunAU, right.distanceFromSunAU)}
            rightRatio={right.distanceFromSunAU / Math.max(left.distanceFromSunAU, right.distanceFromSunAU)}
          />
        </div>
      </div>
    </section>
  );
}

function CompareRow({
  label,
  leftVal,
  rightVal,
  leftRatio,
  rightRatio,
}: {
  label: string;
  leftVal: string;
  rightVal: string;
  leftRatio: number;
  rightRatio: number;
}) {
  return (
    <div className="solaris-glass rounded-2xl p-4">
      <p className="text-center font-mono text-[10px] uppercase tracking-[0.18em] text-[#a8b4c8]">
        {label}
      </p>
      <div className="mt-2.5 grid grid-cols-2 gap-4">
        <div>
          <p className="text-xs font-semibold text-white sm:text-sm">{leftVal}</p>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#080e1c]">
            <div
              className="h-full rounded-full bg-[#4da3ff] transition-all duration-500"
              style={{ width: `${Math.max(8, Math.min(100, leftRatio * 100))}%` }}
            />
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs font-semibold text-white sm:text-sm">{rightVal}</p>
          <div className="mt-1.5 flex h-1.5 justify-end overflow-hidden rounded-full bg-[#080e1c]">
            <div
              className="h-full rounded-full bg-[#9b72ff] transition-all duration-500"
              style={{ width: `${Math.max(8, Math.min(100, rightRatio * 100))}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
