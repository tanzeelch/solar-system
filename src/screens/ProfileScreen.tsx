'use client';

import { useState } from 'react';
import type { PlanetId } from '@/config/assets';
import { DAILY_SPACE_FACTS, PLANETS, PLANET_MAP, getDailySpaceFact } from '@/data/planets';
import type { SolarisPersistedState, SolarisPreferences } from '@/hooks/useSolarisState';
import { solarisAudio } from '@/utils/audio';

interface ProfileScreenProps {
  state: SolarisPersistedState;
  onUpdatePreferences: (patch: Partial<SolarisPreferences>) => void;
  onToggleFavorite: (id: PlanetId) => void;
  onInspectIn3D: (id: PlanetId) => void;
  onToggleSound: () => void;
  onResetProgress: () => void;
}

export default function ProfileScreen({
  state,
  onUpdatePreferences,
  onToggleFavorite,
  onInspectIn3D,
  onToggleSound,
  onResetProgress,
}: ProfileScreenProps) {
  const [randomFact, setRandomFact] = useState<string>(() => getDailySpaceFact());

  const shuffleFact = () => {
    solarisAudio.playChime('tap');
    const idx = Math.floor(Math.random() * DAILY_SPACE_FACTS.length);
    setRandomFact(DAILY_SPACE_FACTS[idx]);
  };

  return (
    <section
      aria-label="Explorer Profile and Preferences"
      className="fixed inset-0 z-30 overflow-y-auto bg-[#03050d]/88 px-4 pb-28 pt-safe backdrop-blur-md solaris-scroll md:pl-28 md:pr-8 md:pb-10"
    >
      <div className="mx-auto max-w-3xl space-y-5 pt-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#4da3ff]">
            EXPLORER LOG & SETTINGS
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Mission Profile
          </h1>
        </div>

        {/* Discovery & Quiz Summary */}
        <div className="grid grid-cols-3 gap-3">
          <StatTile label="Discovered" value={`${state.discovered.length} / ${PLANETS.length}`} />
          <StatTile label="Favorites" value={`${state.favorites.length}`} />
          <StatTile
            label="Quiz Best"
            value={state.bestQuizScore !== null ? `${state.bestQuizScore}/10` : '—'}
          />
        </div>

        {/* Saved Favorites */}
        <div className="solaris-glass rounded-3xl p-5">
          <h2 className="font-mono text-xs uppercase tracking-[0.18em] text-[#ffc857]">
            Favorite Worlds
          </h2>
          {state.favorites.length === 0 ? (
            <p className="mt-2 text-xs text-[#a8b4c8]">
              No favorites saved yet. Tap the heart or star icon on any planet to bookmark it here.
            </p>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              {state.favorites.map((id) => {
                const p = PLANET_MAP[id];
                if (!p) return null;
                return (
                  <div
                    key={id}
                    className="flex items-center gap-2 rounded-2xl border border-white/12 bg-[#080e1c]/80 px-3 py-2"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        solarisAudio.playChime('confirm');
                        onInspectIn3D(id);
                      }}
                      className="flex items-center gap-2 text-xs font-medium text-white hover:text-[#4da3ff]"
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: p.accentHex }}
                      />
                      <span>{p.name}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(id)}
                      aria-label={`Remove ${p.name}`}
                      className="text-xs text-[#a8b4c8] hover:text-white"
                    >
                      ✕
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Discovered Planets Checklist */}
        <div className="solaris-glass rounded-3xl p-5">
          <h2 className="font-mono text-xs uppercase tracking-[0.18em] text-[#4da3ff]">
            Solar System Discovery Log
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {PLANETS.map((p) => {
              const found = state.discovered.includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    solarisAudio.playChime('select');
                    onInspectIn3D(p.id);
                  }}
                  className={`flex items-center gap-2 rounded-2xl border px-3 py-2.5 text-left text-xs transition ${
                    found
                      ? 'border-[#4da3ff]/40 bg-[#4da3ff]/12 text-white'
                      : 'border-white/8 bg-[#080e1c]/60 text-[#a8b4c8]'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: found ? p.accentHex : '#39465c' }}
                  />
                  <span className="truncate font-medium">{p.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Random Space Fact */}
        <div className="solaris-glass rounded-3xl p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-mono text-xs uppercase tracking-[0.18em] text-[#9b72ff]">
              Random Scientific Fact
            </h2>
            <button
              type="button"
              onClick={shuffleFact}
              className="rounded-xl border border-white/12 bg-white/5 px-3 py-1.5 font-mono text-[11px] text-white hover:bg-white/10"
            >
              Shuffle Fact
            </button>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-[#a8b4c8]">{randomFact}</p>
        </div>

        {/* Preferences */}
        <div className="solaris-glass rounded-3xl p-5 space-y-3">
          <h2 className="font-mono text-xs uppercase tracking-[0.18em] text-[#a8b4c8]">
            Planetarium Preferences
          </h2>

          <PrefToggle
            label="Ambient Space Sound & Chimes"
            description="Subtle procedural soundscape (starts only when enabled)"
            enabled={state.preferences.soundEnabled}
            onToggle={onToggleSound}
          />
          <PrefToggle
            label="Show Orbital Paths"
            description="Render heliocentric orbital rings in the 3D scene"
            enabled={state.preferences.showOrbits}
            onToggle={() =>
              onUpdatePreferences({ showOrbits: !state.preferences.showOrbits })
            }
          />
          <PrefToggle
            label="High-Quality Post-Processing (Bloom & HiDPI)"
            description="Disable for extended battery life on older mobile devices"
            enabled={state.preferences.highQuality}
            onToggle={() =>
              onUpdatePreferences({ highQuality: !state.preferences.highQuality })
            }
          />

          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                solarisAudio.playChime('tap');
                onResetProgress();
              }}
              className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-2 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
            >
              Reset Exploration Log
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="solaris-glass rounded-2xl p-4 text-center">
      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#a8b4c8]">{label}</p>
      <p className="mt-1 text-xl font-semibold text-white">{value}</p>
    </div>
  );
}

function PrefToggle({
  label,
  description,
  enabled,
  onToggle,
}: {
  label: string;
  description: string;
  enabled: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/8 bg-[#080e1c]/75 px-4 py-3">
      <div>
        <p className="text-sm font-medium text-white">{label}</p>
        <p className="text-xs text-[#a8b4c8]">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        onClick={onToggle}
        className={`relative h-7 w-12 shrink-0 rounded-full transition ${
          enabled ? 'bg-[#4da3ff]' : 'bg-white/15'
        }`}
      >
        <span
          className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${
            enabled ? 'left-6' : 'left-1'
          }`}
        />
      </button>
    </div>
  );
}
