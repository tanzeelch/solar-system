import Image from 'next/image';
import Link from 'next/link';
import type { Project } from '@/data/projects';

interface ProjectCardProps {
  project: Project;
  index: number;
}

export default function ProjectCard({ project, index }: ProjectCardProps) {
  const numberLabel = String(index + 1).padStart(2, '0');
  const visibleTech = project.technologies.slice(0, 4);
  const extraTechCount = Math.max(0, project.technologies.length - visibleTech.length);

  return (
    <article className="group flex flex-col">
      <Link
        href={`/projects/${project.slug}`}
        className="block focus-visible:outline-none"
      >
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-[#efe9dc]/12 bg-[#0d0d11] transition-colors duration-500 group-hover:border-[#efe9dc]/30 group-focus-visible:border-[#d92b1e]">
          <Image
            src={project.thumbnail.src}
            alt={project.thumbnail.alt}
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            loading="lazy"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070709]/60 via-transparent to-transparent opacity-60 transition-opacity duration-500 group-hover:opacity-35" />

          <div className="absolute top-4 left-4 flex items-center gap-2">
            <span className="rounded-full border border-[#efe9dc]/15 bg-[#070709]/75 px-2.5 py-1 font-mono text-[10px] tracking-[0.16em] text-[#efe9dc] backdrop-blur-sm">
              {numberLabel}
            </span>
            {project.featured && (
              <span className="rounded-full border border-[#d92b1e]/40 bg-[#070709]/75 px-2.5 py-1 font-mono text-[10px] tracking-[0.16em] text-[#efe9dc] uppercase backdrop-blur-sm">
                Featured
              </span>
            )}
          </div>

          <span className="absolute right-4 bottom-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#efe9dc]/20 bg-[#070709]/75 text-xs text-[#efe9dc] opacity-0 backdrop-blur-sm transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100">
            ↗
          </span>
        </div>

        <div className="mt-5 flex items-baseline justify-between gap-4">
          <h3 className="text-xl font-normal tracking-[-0.015em] text-[#efe9dc] transition-colors duration-300 group-hover:text-white sm:text-2xl">
            {project.title}
          </h3>
          <span className="shrink-0 font-mono text-xs tracking-[0.12em] text-[#928d84]">
            {project.year}
          </span>
        </div>

        <p className="mt-1 font-mono text-[11px] tracking-[0.16em] text-[#928d84] uppercase">
          {project.category}
        </p>

        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-[#928d84]">
          {project.description}
        </p>
      </Link>

      {project.technologies.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Technologies used">
          {visibleTech.map((tech) => (
            <li
              key={tech}
              className="rounded-full border border-[#efe9dc]/10 bg-[#0d0d11] px-2.5 py-0.5 font-mono text-[10px] tracking-[0.1em] text-[#928d84]"
            >
              {tech}
            </li>
          ))}
          {extraTechCount > 0 && (
            <li className="rounded-full border border-[#efe9dc]/10 px-2.5 py-0.5 font-mono text-[10px] tracking-[0.1em] text-[#5c5852]">
              +{extraTechCount}
            </li>
          )}
        </ul>
      )}
    </article>
  );
}
