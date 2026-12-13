'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import type { SelectedCardInfo } from '@/components/three/SpiralScene';
import Navbar from '@/components/sections/Navbar';
import Hero from '@/components/sections/Hero';
import LandingSection from '@/components/sections/LandingSection';
import ProjectsSection from '@/components/sections/ProjectsSection';
import AboutSection from '@/components/sections/AboutSection';
import ContactSection from '@/components/sections/ContactSection';
import Footer from '@/components/sections/Footer';
import type { Project } from '@/data/projects';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import {
  evaluateScenePose,
  getScrollProgressForSlot,
  type ScenePose,
} from '@/lib/animation';

const SceneCanvas = dynamic(() => import('@/components/three/SceneCanvas'), {
  ssr: false,
});

interface PortfolioExperienceProps {
  projects: Project[];
}

export default function PortfolioExperience({
  projects,
}: PortfolioExperienceProps) {
  const reducedMotion = useReducedMotion();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const lowerSectionsRef = useRef<HTMLDivElement | null>(null);

  const introProgressRef = useRef(0);
  const postIntroFadeRef = useRef(0);

  const [pose, setPose] = useState<ScenePose>(() => evaluateScenePose(0, 0));
  const [slots, setSlots] = useState<SelectedCardInfo[]>([]);
  const [manualCard, setManualCard] = useState<SelectedCardInfo | null>(null);
  const [clearSignal, setClearSignal] = useState(0);
  const [flipSignal, setFlipSignal] = useState(0);

  useEffect(() => {
    if (reducedMotion) {
      introProgressRef.current = 1;
      postIntroFadeRef.current = 0;
      setPose(evaluateScenePose(1, 0));
    }
  }, [reducedMotion]);

  useEffect(() => {
    if (reducedMotion) return;

    gsap.registerPlugin(ScrollTrigger);

    const trackEl = trackRef.current;
    const lowerEl = lowerSectionsRef.current;
    if (!trackEl) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: trackEl,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          introProgressRef.current = self.progress;
          const nextPose = evaluateScenePose(self.progress, postIntroFadeRef.current);
          setPose(nextPose);
          if (!nextPose.inInteractiveGallery) {
            setManualCard(null);
          }
        },
      });

      if (lowerEl) {
        ScrollTrigger.create({
          trigger: lowerEl,
          start: 'top bottom',
          end: 'bottom bottom',
          scrub: true,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            postIntroFadeRef.current = self.progress;
          },
        });
      }
    });

    return () => {
      ctx.revert();
    };
  }, [reducedMotion]);

  const handleSelectCard = useCallback((card: SelectedCardInfo | null) => {
    setManualCard(card);
  }, []);

  const handleClearManualCard = useCallback(() => {
    setManualCard(null);
    setClearSignal((n) => n + 1);
  }, []);

  const handleFlipCard = useCallback(() => {
    setFlipSignal((n) => n + 1);
  }, []);

  const handleSelectSlot = useCallback((slotIndex: number) => {
    const trackEl = trackRef.current;
    if (!trackEl) return;
    setManualCard(null);
    setClearSignal((n) => n + 1);
    const trackSpan = Math.max(1, trackEl.offsetHeight - window.innerHeight);
    const targetProgress = getScrollProgressForSlot(slotIndex);
    window.scrollTo({
      top: trackEl.offsetTop + targetProgress * trackSpan,
      behavior: 'smooth',
    });
  }, []);

  return (
    <main className="relative overflow-x-clip">
      <SceneCanvas
        introProgressRef={introProgressRef}
        postIntroFadeRef={postIntroFadeRef}
        projects={projects}
        reducedMotion={reducedMotion}
        interactiveEnabled={pose.inInteractiveGallery && !reducedMotion}
        clearSelectionSignal={clearSignal}
        flipSelectionSignal={flipSignal}
        onSelectCard={handleSelectCard}
        onSlotsReady={setSlots}
      />

      <Navbar navReveal={reducedMotion ? 1 : pose.navReveal} />

      <div className="pointer-events-none relative z-10">
        <Hero
          trackRef={trackRef}
          pose={pose}
          reducedMotion={reducedMotion}
          slots={slots}
          manualCard={manualCard}
          onSelectSlot={handleSelectSlot}
          onFlipCard={handleFlipCard}
          onClearManualCard={handleClearManualCard}
        />

        <div ref={lowerSectionsRef} className="pointer-events-auto">
          <LandingSection projectCount={projects.length} />
          <ProjectsSection projects={projects} />
          <AboutSection />
          <ContactSection />
          <Footer />
        </div>
      </div>
    </main>
  );
}
