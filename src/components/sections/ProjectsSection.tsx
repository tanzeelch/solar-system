import ProjectsGrid from '@/components/projects/ProjectsGrid';
import type { Project } from '@/data/projects';

interface ProjectsSectionProps {
  projects: Project[];
}

export default function ProjectsSection({ projects }: ProjectsSectionProps) {
  return (
    <section
      id="work"
      aria-labelledby="work-heading"
      className="relative z-10 border-t border-[#efe9dc]/10 bg-[#070709]/92 py-24 sm:py-32"
    >
      <div className="mx-auto max-w-6xl px-6 sm:px-8">
        <div className="mb-14 flex flex-col justify-between gap-6 border-b border-[#efe9dc]/10 pb-8 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[11px] tracking-[0.22em] text-[#d92b1e] uppercase">
              Selected Work
            </p>
            <h2
              id="work-heading"
              className="mt-3 font-serif text-3xl font-normal tracking-[-0.02em] text-[#efe9dc] sm:text-5xl"
            >
              Real Projects Archive
            </h2>
          </div>

          <p className="max-w-sm text-sm leading-relaxed text-[#928d84]">
            Structured two-column showcase powered exclusively by verified
            entries in <span className="font-mono text-[#efe9dc]">src/data/projects.ts</span>.
          </p>
        </div>

        <ProjectsGrid projects={projects} />
      </div>
    </section>
  );
}
