import { siteConfig } from '@/data/site';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative z-10 border-t border-[#efe9dc]/10 bg-[#070709] py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-6 sm:flex-row sm:items-center sm:px-8">
        <div className="flex items-center gap-3 font-mono text-[11px] tracking-[0.18em] text-[#928d84] uppercase">
          <span className="h-1.5 w-1.5 rounded-full bg-[#d92b1e]" />
          <span>
            {siteConfig.brandName} © {year}
          </span>
        </div>

        <p className="font-mono text-[11px] tracking-[0.14em] text-[#5c5852]">
          Built with Next.js, Three.js &amp; GSAP ScrollTrigger
        </p>
      </div>
    </footer>
  );
}
