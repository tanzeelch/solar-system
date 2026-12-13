import type { Project } from '@/data/projects';
import ProjectCard from './ProjectCard';

interface ProjectsGridProps {
  projects: Project[];
}

const EMPTY_SLOTS = ['01', '02'] as const;

export default function ProjectsGrid({ projects }: ProjectsGridProps) {
  if (projects.length === 0) {
    return (
      <div className="space-y-10">
        <div className="grid grid-cols-1 gap-x-10 gap-y-12 md:grid-cols-2">
          {EMPTY_SLOTS.map((slot) => (
            <div
              key={slot}
              className="flex flex-col rounded-xl border border-dashed border-[#efe9dc]/14 bg-[#0d0d11]/70 p-6 sm:p-8"
            >
              <div className="studio-grid-bg flex aspect-[16/10] w-full flex-col items-center justify-center rounded-lg border border-[#efe9dc]/8 bg-[#070709]/80 p-6 text-center">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#efe9dc]/18 font-mono text-[11px] text-[#928d84]">
                  {slot}
                </span>
                <p className="mt-4 font-mono text-[11px] tracking-[0.2em] text-[#efe9dc]/80 uppercase">
                  Open Project Slot
                </p>
                <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#928d84]">
                  Reserved for a verified real project. No placeholder case studies
                  are generated.
                </p>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <span className="font-mono text-[10px] tracking-[0.14em] text-[#928d84] uppercase sm:text-[11px] sm:tracking-[0.16em]">
                  Slot {slot} · Unassigned
                </span>
                <span className="font-mono text-[10px] text-[#5c5852] sm:text-[11px]">
                  2-Col Desktop Grid
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-[#efe9dc]/10 bg-[#0d0d11]/80 px-6 py-5 sm:flex sm:items-center sm:justify-between sm:gap-6">
          <div>
            <p className="font-mono text-[11px] tracking-[0.18em] text-[#efe9dc] uppercase">
              Add Your First Real Project
            </p>
            <p className="mt-1 text-sm text-[#928d84]">
              Append an entry to{' '}
              <code className="rounded bg-[#14141a] px-1.5 py-0.5 font-mono text-xs text-[#efe9dc]">
                src/data/projects.ts
              </code>{' '}
              and place media under{' '}
              <code className="rounded bg-[#14141a] px-1.5 py-0.5 font-mono text-xs text-[#efe9dc]">
                public/projects/
              </code>
              . Cards and{' '}
              <code className="rounded bg-[#14141a] px-1.5 py-0.5 font-mono text-xs text-[#efe9dc]">
                /projects/[slug]
              </code>{' '}
              pages render automatically.
            </p>
          </div>
          <span className="mt-3 inline-block shrink-0 rounded-full border border-[#efe9dc]/15 px-3 py-1 font-mono text-[10px] tracking-[0.16em] text-[#928d84] uppercase sm:mt-0">
            0 Projects Published
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-x-10 gap-y-14 md:grid-cols-2">
      {projects.map((project, idx) => (
        <ProjectCard key={project.id} project={project} index={idx} />
      ))}
    </div>
  );
}
