'use client';

import { useCallback, useEffect, useState } from 'react';
import type { PlanetId } from '@/config/assets';

export type AppTab = 'explore' | 'planets' | 'compare' | 'quiz' | 'profile';
export type OrbitalMode = 'realistic' | 'top-down' | 'simplified';
export type SizeScaleMode = 'showcase' | 'true';

export interface SolarisPreferences {
  showOrbits: boolean;
  showMoons: boolean;
  sizeScale: SizeScaleMode;
  orbitalMode: OrbitalMode;
  soundEnabled: boolean;
  highQuality: boolean;
}

export interface SolarisPersistedState {
  favorites: PlanetId[];
  discovered: PlanetId[];
  bestQuizScore: number | null;
  quizzesCompleted: number;
  preferences: SolarisPreferences;
}

const STORAGE_KEY = 'solaris-explorer-state-v1';

const DEFAULT_STATE: SolarisPersistedState = {
  favorites: ['earth', 'saturn'],
  discovered: ['earth'],
  bestQuizScore: null,
  quizzesCompleted: 0,
  preferences: {
    showOrbits: true,
    showMoons: true,
    sizeScale: 'showcase',
    orbitalMode: 'realistic',
    soundEnabled: false,
    highQuality: true,
  },
};

export function useSolarisState() {
  const [state, setState] = useState<SolarisPersistedState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SolarisPersistedState>;
        setState({
          favorites: Array.isArray(parsed.favorites) ? parsed.favorites : DEFAULT_STATE.favorites,
          discovered: Array.isArray(parsed.discovered) ? parsed.discovered : DEFAULT_STATE.discovered,
          bestQuizScore: typeof parsed.bestQuizScore === 'number' ? parsed.bestQuizScore : null,
          quizzesCompleted:
            typeof parsed.quizzesCompleted === 'number' ? parsed.quizzesCompleted : 0,
          preferences: {
            ...DEFAULT_STATE.preferences,
            ...(parsed.preferences ?? {}),
          },
        });
      } else {
        // Auto-detect low-power devices on first visit so weak GPUs/mobiles stay smooth
        const nav = navigator as Navigator & { deviceMemory?: number };
        const lowCores = typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4;
        const lowMem = typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4;
        const narrowMobile = window.innerWidth < 640;
        if (lowCores || lowMem || narrowMobile) {
          setState((prev) => ({
            ...prev,
            preferences: {
              ...prev.preferences,
              highQuality: false,
            },
          }));
        }
      }
    } catch {
      // Ignore storage access errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state, hydrated]);

  const toggleFavorite = useCallback((planetId: PlanetId) => {
    setState((prev) => {
      const exists = prev.favorites.includes(planetId);
      return {
        ...prev,
        favorites: exists
          ? prev.favorites.filter((id) => id !== planetId)
          : [...prev.favorites, planetId],
      };
    });
  }, []);

  const markDiscovered = useCallback((planetId: PlanetId) => {
    setState((prev) => {
      if (prev.discovered.includes(planetId)) return prev;
      return {
        ...prev,
        discovered: [...prev.discovered, planetId],
      };
    });
  }, []);

  const recordQuizScore = useCallback((score: number) => {
    setState((prev) => ({
      ...prev,
      bestQuizScore: prev.bestQuizScore === null ? score : Math.max(prev.bestQuizScore, score),
      quizzesCompleted: prev.quizzesCompleted + 1,
    }));
  }, []);

  const updatePreferences = useCallback((patch: Partial<SolarisPreferences>) => {
    setState((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        ...patch,
      },
    }));
  }, []);

  const resetProgress = useCallback(() => {
    setState(DEFAULT_STATE);
  }, []);

  return {
    state,
    hydrated,
    toggleFavorite,
    markDiscovered,
    recordQuizScore,
    updatePreferences,
    resetProgress,
  };
}
