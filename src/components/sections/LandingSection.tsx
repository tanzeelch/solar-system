import { siteConfig } from '@/data/site';

interface LandingSectionProps {
  projectCount: number;
}

export default function LandingSection({ projectCount }: LandingSectionProps) {
  return (
    <section
      aria-label="Studio summary"
      className="relative z-10 border-t border-[#efe9dc]/10 bg-[#070709]/85 backdrop-blur-sm"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-6 py-16 sm:grid-cols-3 sm:px-8 sm:py-20">
        <div>
          <p className="font-mono text-[11px] tracking-[0.2em] text-[#928d84] uppercase">
            Discipline
          </p>
          <p className="mt-2 text-sm text-[#efe9dc]">{siteConfig.tagline}</p>
        </div>

        <div>
          <p className="font-mono text-[11px] tracking-[0.2em] text-[#928d84] uppercase">
            Rendering Approach
          </p>
          <p className="mt-2 text-sm text-[#efe9dc]">
            Procedural WebGL · Zero Pre-Rendered Video
          </p>
        </div>

        <div>
          <p className="font-mono text-[11px] tracking-[0.2em] text-[#928d84] uppercase">
            Selected Archive
          </p>
          <p className="mt-2 text-sm text-[#efe9dc]">
            {projectCount === 0
              ? 'Ready for real entries in src/data/projects.ts'
              : `${projectCount} ${projectCount === 1 ? 'Published Project' : 'Published Projects'}`}
          </p>
        </div>
      </div>
    </section>
  );
}
