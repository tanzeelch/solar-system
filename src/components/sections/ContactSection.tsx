import { siteConfig } from '@/data/site';

export default function ContactSection() {
  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="relative z-10 border-t border-[#efe9dc]/10 bg-[#0d0d11] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-6xl px-6 sm:px-8">
        <div className="flex flex-col justify-between gap-10 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] tracking-[0.22em] text-[#d92b1e] uppercase">
              {siteConfig.contactEyebrow}
            </p>
            <h2
              id="contact-heading"
              className="mt-3 font-serif text-3xl font-normal tracking-[-0.02em] text-[#efe9dc] sm:text-5xl"
            >
              {siteConfig.contactHeadline}
            </h2>
            <p className="mt-4 font-mono text-xs text-[#5c5852]">
              {siteConfig.contactNote}
            </p>
          </div>

          <div className="flex flex-col items-start gap-4 lg:items-end">
            <a
              href={`mailto:${siteConfig.contactEmail}`}
              className="group inline-flex items-center gap-3 rounded-full border border-[#efe9dc]/25 bg-[#070709] px-6 py-3.5 text-sm tracking-[0.04em] text-[#efe9dc] transition-colors hover:border-[#efe9dc]"
            >
              <span>{siteConfig.contactEmail}</span>
              <span
                aria-hidden="true"
                className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              >
                ↗
              </span>
            </a>

            <div className="flex items-center gap-5">
              {siteConfig.socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  className="font-mono text-[11px] tracking-[0.16em] text-[#928d84] uppercase transition-colors hover:text-[#efe9dc]"
                >
                  {social.label}
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
