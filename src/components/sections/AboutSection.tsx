import { siteConfig } from '@/data/site';

export default function AboutSection() {
  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="relative z-10 border-t border-[#efe9dc]/10 bg-[#070709] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-6xl px-6 sm:px-8">
        <div className="grid grid-cols-1 gap-14 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <p className="font-mono text-[11px] tracking-[0.22em] text-[#d92b1e] uppercase">
              {siteConfig.aboutEyebrow}
            </p>
            <h2
              id="about-heading"
              className="mt-3 font-serif text-3xl font-normal tracking-[-0.02em] text-[#efe9dc] sm:text-5xl"
            >
              {siteConfig.aboutHeadline}
            </h2>
          </div>

          <div className="space-y-6 lg:col-span-7">
            {siteConfig.aboutParagraphs.map((paragraph, idx) => (
              <p
                key={idx}
                className="text-base leading-relaxed text-[#928d84] sm:text-lg"
              >
                {paragraph}
              </p>
            ))}

            <div className="grid grid-cols-1 gap-8 border-t border-[#efe9dc]/10 pt-10 sm:grid-cols-3">
              {siteConfig.capabilities.map((cap) => (
                <div key={cap.label}>
                  <h3 className="font-mono text-[11px] tracking-[0.18em] text-[#efe9dc] uppercase">
                    {cap.label}
                  </h3>
                  <ul className="mt-3 space-y-2 text-sm text-[#928d84]">
                    {cap.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
