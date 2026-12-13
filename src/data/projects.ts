export interface ProjectImage {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  caption?: string;
}

export interface Project {
  /** Unique identifier (e.g. "01", "proj-architecture") */
  id: string;
  /** URL-safe slug for `/projects/[slug]` */
  slug: string;
  /** Display title of the real project */
  title: string;
  /** Discipline or category (e.g. "Interactive Web / 3D", "Design System") */
  category: string;
  /** Concise summary shown on the two-column showcase card */
  description: string;
  /** Optional extended case study overview rendered on the dedicated detail page */
  longDescription?: string;
  /** Primary preview image (local path under /public or configured remote domain) */
  thumbnail: ProjectImage;
  /** Optional gallery images shown on `/projects/[slug]` */
  gallery: ProjectImage[];
  /** Live URL or repository URL */
  url?: string;
  /** Label for external link button (defaults to "Visit Live Project") */
  urlLabel?: string;
  /** Technologies and tools used */
  technologies: string[];
  /** Release or completion year */
  year: string;
  /** Optional role description */
  role?: string;
  /** Whether the project should be highlighted as featured */
  featured: boolean;
}

/**
 * REAL PROJECTS ONLY
 * ------------------
 * Keep this array empty until you add your own real projects.
 * Adding a project here automatically renders it in the two-column
 * desktop showcase and generates its `/projects/[slug]` detail route.
 *
 * Example entry (copy, uncomment, and replace with real project assets):
 *
 * {
 *   id: '01',
 *   slug: 'my-real-project',
 *   title: 'My Real Project',
 *   category: 'Web Engineering & 3D',
 *   description: 'Brief two-sentence editorial summary of the project.',
 *   longDescription: 'Extended context, architecture notes, and measurable outcomes.',
 *   thumbnail: {
 *     src: '/projects/my-real-project/cover.avif',
 *     alt: 'Preview of My Real Project interface',
 *     width: 1600,
 *     height: 1000,
 *   },
 *   gallery: [
 *     {
 *       src: '/projects/my-real-project/detail-01.webp',
 *       alt: 'Detail view of My Real Project',
 *       width: 1600,
 *       height: 1000,
 *       caption: 'Interactive viewport state',
 *     },
 *   ],
 *   url: 'https://your-project-url.com',
 *   urlLabel: 'Launch Project',
 *   technologies: ['Next.js', 'TypeScript', 'Three.js', 'GSAP'],
 *   year: '2026',
 *   role: 'Design & Engineering',
 *   featured: true,
 * }
 */
export const projects: Project[] = [];

export function getProjectBySlug(slug: string): Project | undefined {
  return projects.find((project) => project.slug === slug);
}

export function getFeaturedProjects(): Project[] {
  return projects.filter((project) => project.featured);
}
