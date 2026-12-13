'use client';

import type { AppTab } from '@/hooks/useSolarisState';
import { solarisAudio } from '@/utils/audio';

interface AppNavProps {
  activeTab: AppTab;
  onChangeTab: (tab: AppTab) => void;
  favoritesCount: number;
}

interface NavItem {
  id: AppTab;
  label: string;
  icon: (active: boolean) => React.ReactNode;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'explore',
    label: 'EXPLORE',
    icon: (active) => (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={active ? 2.1 : 1.7}
        className="h-5 w-5"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M15.8 8.2l-2.3 5.3-5.3 2.3 2.3-5.3 5.3-2.3z" />
      </svg>
    ),
  },
  {
    id: 'planets',
    label: 'PLANETS',
    icon: (active) => (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={active ? 2.1 : 1.7}
        className="h-5 w-5"
      >
        <circle cx="12" cy="12" r="5.5" />
        <ellipse
          cx="12"
          cy="12"
          rx="10.5"
          ry="3.6"
          transform="rotate(-24 12 12)"
        />
      </svg>
    ),
  },
  {
    id: 'compare',
    label: 'COMPARE',
    icon: (active) => (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={active ? 2.1 : 1.7}
        className="h-5 w-5"
      >
        <circle cx="7.5" cy="12" r="4" />
        <circle cx="16.5" cy="12" r="5" />
      </svg>
    ),
  },
  {
    id: 'quiz',
    label: 'QUIZ',
    icon: (active) => (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={active ? 2.1 : 1.7}
        className="h-5 w-5"
      >
        <path d="M12 3l2.2 4.8L19.5 8.5l-3.9 3.6 1 5.2L12 14.8l-4.6 2.5 1-5.2-3.9-3.6 5.3-.7L12 3z" />
      </svg>
    ),
  },
  {
    id: 'profile',
    label: 'PROFILE',
    icon: (active) => (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={active ? 2.1 : 1.7}
        className="h-5 w-5"
      >
        <circle cx="12" cy="8.5" r="3.5" />
        <path d="M5 19.5c1.3-3.2 4.1-4.8 7-4.8s5.7 1.6 7 4.8" strokeLinecap="round" />
      </svg>
    ),
  },
];

export default function AppNav({ activeTab, onChangeTab, favoritesCount }: AppNavProps) {
  const handleSelect = (tab: AppTab) => {
    solarisAudio.playChime('tap');
    onChangeTab(tab);
  };

  return (
    <>
      {/* Mobile / Tablet Bottom Navigation Bar */}
      <nav
        aria-label="Primary Navigation"
        className="fixed inset-x-0 bottom-0 z-40 px-3 pb-safe md:hidden"
      >
        <div className="solaris-glass mx-auto flex max-w-lg items-center justify-around rounded-2xl px-1.5 py-1.5">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`relative flex min-h-[48px] flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 transition-all duration-200 ${
                  active
                    ? 'bg-[#4da3ff]/15 text-white'
                    : 'text-[#a8b4c8] hover:text-white active:scale-95'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <span className={active ? 'text-[#4da3ff]' : 'text-[#a8b4c8]'}>
                  {item.icon(active)}
                </span>
                <span className="text-[10px] font-medium tracking-[0.12em]">{item.label}</span>
                {item.id === 'profile' && favoritesCount > 0 && (
                  <span className="absolute right-2.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#ffc857]" />
                )}
                {active && (
                  <span className="absolute -bottom-0.5 h-0.5 w-6 rounded-full bg-[#4da3ff]" />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Desktop Left Floating Navigation Rail */}
      <nav
        aria-label="Desktop Navigation"
        className="fixed left-5 top-1/2 z-40 hidden -translate-y-1/2 flex-col gap-2 md:flex"
      >
        <div className="solaris-glass flex flex-col gap-1.5 rounded-2xl p-2">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`group relative flex min-w-[74px] flex-col items-center justify-center gap-1.5 rounded-xl px-3 py-3 transition-all duration-200 ${
                  active
                    ? 'bg-[#4da3ff]/16 text-white ring-1 ring-[#4da3ff]/35'
                    : 'text-[#a8b4c8] hover:bg-white/5 hover:text-white'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <span className={active ? 'text-[#4da3ff]' : 'text-[#a8b4c8] group-hover:text-white'}>
                  {item.icon(active)}
                </span>
                <span className="text-[10px] font-medium tracking-[0.14em]">{item.label}</span>
                {item.id === 'profile' && favoritesCount > 0 && (
                  <span className="absolute right-2 top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ffc857]/20 px-1 font-mono text-[9px] font-semibold text-[#ffc857]">
                    {favoritesCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
