'use client';

import Link from 'next/link';
import { siteConfig } from '@/data/site';

interface NavbarProps {
  navReveal: number;
}

export default function Navbar({ navReveal }: NavbarProps) {
  if (navReveal <= 0.02) {
    return null;
  }

  return (
    <header
      className="fixed top-0 left-0 right-0 z-40 border-b border-[#efe9dc]/10 bg-[#070709]/85 backdrop-blur-md transition-opacity duration-300"
      style={{ opacity: navReveal }}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-8">
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-2.5 text-xs tracking-[0.22em] text-[#efe9dc] uppercase"
        >
          <span className="inline-block h-2 w-2 rounded-full bg-[#d92b1e] transition-transform duration-300 group-hover:scale-125" />
          <span className="font-medium">{siteConfig.brandName}</span>
          <span className="hidden text-[#928d84] sm:inline">
            / {siteConfig.brandMark}
          </span>
        </Link>

        <nav aria-label="Primary navigation" className="flex items-center gap-4 sm:gap-6">
          {siteConfig.links.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="whitespace-nowrap text-[11px] tracking-[0.14em] text-[#928d84] uppercase transition-colors hover:text-[#efe9dc] sm:text-xs sm:tracking-[0.16em]"
            >
              {item.label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}
