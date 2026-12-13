export const siteConfig = {
  brandName: 'STUDIO',
  brandMark: '01',
  tagline: 'Interactive 3D & Web Engineering',
  heroEyebrow: 'DIGITAL PORTFOLIO · REAL-TIME WEBGL',
  heroHeadline: 'Precision systems shaped in code, light, and motion.',
  heroSubheadline:
    'Independent creative development focused on real-time 3D interfaces, lightweight frontend architecture, and tactile editorial experiences.',
  aboutEyebrow: 'PRACTICE & APPROACH',
  aboutHeadline:
    'Every surface, transition, and interaction engineered from first principles.',
  aboutParagraphs: [
    'Working across real-time WebGL, modern React architecture, and motion choreography, each build pairs physical material discipline with strict performance budgets.',
    'Procedural geometry replaces heavy video loops and bloated model payloads—allowing interfaces to respond continuously to scroll, pointer movement, and device capability.',
  ],
  capabilities: [
    {
      label: '01 / Architecture',
      items: ['Next.js App Router', 'TypeScript Systems', 'Performance Budgets'],
    },
    {
      label: '02 / Real-Time 3D',
      items: ['Procedural Three.js', 'Physical Shading & PMREM', 'Adaptive Frame Scaling'],
    },
    {
      label: '03 / Motion & UI',
      items: ['GSAP ScrollTrigger', 'Editorial Typography', 'Responsive Interaction'],
    },
  ],
  contactEyebrow: 'INQUIRIES',
  contactHeadline: 'Available for select collaborations and engineering builds.',
  contactEmail: 'hello@studio-portfolio.example',
  contactNote: 'Replace contact details and profile links in src/data/site.ts.',
  links: [
    { label: 'Work', href: '#work' },
    { label: 'About', href: '#about' },
    { label: 'Contact', href: '#contact' },
  ],
  socialLinks: [
    { label: 'GitHub', href: '#contact' },
    { label: 'LinkedIn', href: '#contact' },
    { label: 'X / Twitter', href: '#contact' },
  ],
} as const;
