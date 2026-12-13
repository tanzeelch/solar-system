'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useState } from 'react';
import type { PlanetId } from '@/config/assets';
import { PLANET_ORDER } from '@/config/assets';
import { useSolarisState, type AppTab } from '@/hooks/useSolarisState';
import type { InspectTarget } from '@/components/three/SolarisCanvas';
import AppNav from '@/navigation/AppNav';
import LoadingOverlay from '@/components/LoadingOverlay';
import ExploreOverlay from '@/screens/ExploreOverlay';
import PlanetsScreen from '@/screens/PlanetsScreen';
import CompareScreen from '@/screens/CompareScreen';
import QuizScreen from '@/screens/QuizScreen';
import ProfileScreen from '@/screens/ProfileScreen';
import { solarisAudio } from '@/utils/audio';

const SolarisCanvas = dynamic(() => import('@/components/three/SolarisCanvas'), {
  ssr: false,
});

export default function SolarisApp() {
  const {
    state,
    toggleFavorite,
    markDiscovered,
    recordQuizScore,
    updatePreferences,
    resetProgress,
  } = useSolarisState();

  const [activeTab, setActiveTab] = useState<AppTab>('explore');
  const [heroDismissed, setHeroDismissed] = useState(false);
  const [selectedTarget, setSelectedTarget] = useState<InspectTarget>('overview');
  const [resetSignal, setResetSignal] = useState(0);

  const [planetsSubView, setPlanetsSubView] = useState<'directory' | 'calculator'>('directory');
  const [calcPlanet, setCalcPlanet] = useState<PlanetId>('mars');

  const [loadProgress, setLoadProgress] = useState(8);
  const [sceneReady, setSceneReady] = useState(false);
  const [loadStatus, setLoadStatus] = useState('Preparing solar system...');

  // Register offline-capable PWA service worker
  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Ignore registration error in unsupported environments
      });
    }
  }, []);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      solarisAudio.stopAmbient();
    };
  }, []);

  const handleLoadProgress = useCallback(
    (progress: number, ready: boolean, status: string) => {
      setLoadProgress(progress);
      setLoadStatus(status);
      if (ready) {
        setSceneReady(true);
      }
    },
    []
  );

  // Safety fallback so loading screen never traps the user on slow/offline networks
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSceneReady(true);
    }, 5500);
    return () => window.clearTimeout(timer);
  }, []);

  const handleSelectTarget = useCallback(
    (target: InspectTarget) => {
      setSelectedTarget(target);
      if (target !== 'overview') {
        setHeroDismissed(true);
      }
      if ((PLANET_ORDER as readonly string[]).includes(target)) {
        markDiscovered(target as PlanetId);
      }
    },
    [markDiscovered]
  );

  const handleInspectIn3D = useCallback(
    (id: PlanetId) => {
      setActiveTab('explore');
      setHeroDismissed(true);
      handleSelectTarget(id);
    },
    [handleSelectTarget]
  );

  const handleOpenCalculator = useCallback((id: PlanetId) => {
    setCalcPlanet(id);
    setPlanetsSubView('calculator');
    setActiveTab('planets');
  }, []);

  const handleToggleSound = useCallback(() => {
    const next = !state.preferences.soundEnabled;
    solarisAudio.setMuted(!next);
    updatePreferences({ soundEnabled: next });
  }, [state.preferences.soundEnabled, updatePreferences]);

  const handleResetCamera = useCallback(() => {
    setSelectedTarget('overview');
    setResetSignal((n) => n + 1);
  }, []);

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#03050d] text-white">
      {/* Persistent 3D Solar System Backdrop */}
      <SolarisCanvas
        selectedTarget={selectedTarget}
        orbitalMode={state.preferences.orbitalMode}
        showOrbits={state.preferences.showOrbits}
        showMoons={state.preferences.showMoons}
        sizeScale={state.preferences.sizeScale}
        highQuality={state.preferences.highQuality}
        introActive={!heroDismissed}
        resetSignal={resetSignal}
        onSelectTarget={handleSelectTarget}
        onLoadProgress={handleLoadProgress}
      />

      {/* Loading Overlay */}
      <LoadingOverlay
        progress={loadProgress}
        visible={!sceneReady}
        status={loadStatus}
      />

      {/* Tab Views */}
      {activeTab === 'explore' && (
        <ExploreOverlay
          heroDismissed={heroDismissed}
          onDismissHero={() => setHeroDismissed(true)}
          selectedTarget={selectedTarget}
          onSelectTarget={handleSelectTarget}
          orbitalMode={state.preferences.orbitalMode}
          onChangeOrbitalMode={(mode) => updatePreferences({ orbitalMode: mode })}
          showOrbits={state.preferences.showOrbits}
          onToggleOrbits={() => updatePreferences({ showOrbits: !state.preferences.showOrbits })}
          showMoons={state.preferences.showMoons}
          onToggleMoons={() => updatePreferences({ showMoons: !state.preferences.showMoons })}
          sizeScale={state.preferences.sizeScale}
          onToggleSizeScale={() =>
            updatePreferences({
              sizeScale: state.preferences.sizeScale === 'true' ? 'showcase' : 'true',
            })
          }
          soundEnabled={state.preferences.soundEnabled}
          onToggleSound={handleToggleSound}
          onResetCamera={handleResetCamera}
          favorites={state.favorites}
          onToggleFavorite={toggleFavorite}
          onOpenCalculator={handleOpenCalculator}
        />
      )}

      {activeTab === 'planets' && (
        <PlanetsScreen
          key={`${planetsSubView}-${calcPlanet}`}
          initialCalculatorPlanet={calcPlanet}
          initialSubView={planetsSubView}
          favorites={state.favorites}
          onToggleFavorite={toggleFavorite}
          onInspectIn3D={handleInspectIn3D}
        />
      )}

      {activeTab === 'compare' && <CompareScreen />}

      {activeTab === 'quiz' && (
        <QuizScreen
          bestScore={state.bestQuizScore}
          quizzesCompleted={state.quizzesCompleted}
          onCompleteQuiz={recordQuizScore}
        />
      )}

      {activeTab === 'profile' && (
        <ProfileScreen
          state={state}
          onUpdatePreferences={updatePreferences}
          onToggleFavorite={toggleFavorite}
          onInspectIn3D={handleInspectIn3D}
          onToggleSound={handleToggleSound}
          onResetProgress={resetProgress}
        />
      )}

      {/* Adaptive Bottom / Desktop Navigation */}
      <AppNav
        activeTab={activeTab}
        onChangeTab={(tab) => {
          if (tab === 'planets' && activeTab !== 'planets') {
            setPlanetsSubView('directory');
          }
          setActiveTab(tab);
        }}
        favoritesCount={state.favorites.length}
      />
    </main>
  );
}
