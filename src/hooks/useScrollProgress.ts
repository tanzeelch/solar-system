'use client';

import { useEffect, useState } from 'react';

export interface ScrollState {
  progress: number;
  scrollY: number;
}

export function useScrollProgress(): ScrollState {
  const [state, setState] = useState<ScrollState>({ progress: 0, scrollY: 0 });

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const scrollY = window.scrollY;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const progress = Math.min(1, Math.max(0, scrollY / maxScroll));
      setState((prev) => {
        if (
          Math.abs(prev.progress - progress) < 0.0005 &&
          Math.abs(prev.scrollY - scrollY) < 0.5
        ) {
          return prev;
        }
        return { progress, scrollY };
      });
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return state;
}
