import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Footer from '@/components/sections/Footer';
import { getProjectBySlug, projects } from '@/data/projects';
import { siteConfig } from '@/data/site';

interface ProjectPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({
  params,
}: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) {
    return { title: `Project Not Found — ${siteConfig.brandName}` };
  }
  return {
    title: `${project.title} — ${siteConfig.brandName}`,
    description: project.description,
  };
}

export default async function ProjectDetailPage({ params }: ProjectPageProps) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);

  if (!project) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-[#070709] text-[#efe9dc]">
      <header className="border-b border-[#efe9dc]/10 bg-[#070709]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6 sm:px-8">
          <Link
            href="/#work"
            className="inline-flex items-center gap-2 font-mono text-xs tracking-[0.16em] text-[#928d84] uppercase transition-colors hover:text-[#efe9dc]"
          >
            <span aria-hidden="true">←</span>
            Back to Work
          </Link>
          <span className="font-mono text-[11px] tracking-[0.2em] text-[#928d84] uppercase">
            {siteConfig.brandName}
          </span>
        </div>
      </header>

      <article className="mx-auto max-w-5xl px-6 py-16 sm:px-8 sm:py-24">
        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] tracking-[0.2em] text-[#d92b1e] uppercase">
          <span>{project.category}</span>
          <span className="text-[#5c5852]">·</span>
          <span className="text-[#928d84]">{project.year}</span>
        </div>

        <h1 className="mt-4 text-4xl font-light tracking-[-0.03em] text-[#efe9dc] sm:text-6xl">
          {project.title}
        </h1>

        <p className="mt-6 max-w-3xl text-lg leading-relaxed text-[#928d84]">
          {project.longDescription || project.description}
        </p>

        <div className="mt-10 grid grid-cols-2 gap-6 border-y border-[#efe9dc]/10 py-6 sm:grid-cols-4">
          <div>
            <p className="font-mono text-[10px] tracking-[0.18em] text-[#5c5852] uppercase">
              Year
            </p>
            <p className="mt-1.5 text-sm text-[#efe9dc]">{project.year}</p>
          </div>
          <div>
            <p className="font-mono text-[10px] tracking-[0.18em] text-[#5c5852] uppercase">
              Category
            </p>
            <p className="mt-1.5 text-sm text-[#efe9dc]">{project.category}</p>
          </div>
          {project.role && (
            <div>
              <p className="font-mono text-[10px] tracking-[0.18em] text-[#5c5852] uppercase">
                Role
              </p>
              <p className="mt-1.5 text-sm text-[#efe9dc]">{project.role}</p>
            </div>
          )}
          {project.url && (
            <div>
              <p className="font-mono text-[10px] tracking-[0.18em] text-[#5c5852] uppercase">
                Link
              </p>
              <a
                href={project.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1.5 inline-flex items-center gap-1.5 text-sm text-[#efe9dc] underline decoration-[#efe9dc]/30 underline-offset-4 hover:decoration-[#efe9dc]"
              >
                {project.urlLabel || 'Visit Project'}
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          )}
        </div>

        <div className="relative mt-12 aspect-[16/10] w-full overflow-hidden rounded-xl border border-[#efe9dc]/12 bg-[#0d0d11]">
          <Image
            src={project.thumbnail.src}
            alt={project.thumbnail.alt}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 1024px"
            className="object-cover"
          />
        </div>

        {project.technologies.length > 0 && (
          <div className="mt-12">
            <h2 className="font-mono text-[11px] tracking-[0.2em] text-[#928d84] uppercase">
              Technologies
            </h2>
            <ul className="mt-4 flex flex-wrap gap-2.5">
              {project.technologies.map((tech) => (
                <li
                  key={tech}
                  className="rounded-full border border-[#efe9dc]/15 bg-[#0d0d11] px-3.5 py-1 font-mono text-xs text-[#efe9dc]"
                >
                  {tech}
                </li>
              ))}
            </ul>
          </div>
        )}

        {project.gallery.length > 0 && (
          <div className="mt-16 space-y-10">
            <h2 className="font-mono text-[11px] tracking-[0.2em] text-[#928d84] uppercase">
              Gallery
            </h2>
            <div className="grid grid-cols-1 gap-8">
              {project.gallery.map((img, i) => (
                <figure
                  key={`${img.src}-${i}`}
                  className="overflow-hidden rounded-xl border border-[#efe9dc]/10 bg-[#0d0d11]"
                >
                  <div className="relative aspect-[16/10] w-full">
                    <Image
                      src={img.src}
                      alt={img.alt}
                      fill
                      loading="lazy"
                      sizes="(max-width: 1024px) 100vw, 1024px"
                      className="object-cover"
                    />
                  </div>
                  {img.caption && (
                    <figcaption className="border-t border-[#efe9dc]/10 px-5 py-3 font-mono text-xs text-[#928d84]">
                      {img.caption}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          </div>
        )}
      </article>

      <Footer />
    </main>
  );
}
