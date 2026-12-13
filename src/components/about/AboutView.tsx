import Image from "next/image";
import SiteFooter from "@/components/SiteFooter";
import Cta from "@/components/ui/Cta";
import { site as liveSite } from "@/content/site";
import { projects as liveProjects, DISCIPLINES, isOfType, type ContentProps } from "@/content/projects";

const DISCIPLINE_NAMES = { "UI/UX": "UI/UX design", Branding: "Brand identity", Motion: "Motion graphics", Illustration: "Illustration" } as const;

/** Every part of the page shares these two columns, so the edges line up all the way down. */
const COLUMNS = "grid gap-x-16 gap-y-6 lg:grid-cols-[24rem_minmax(0,1fr)]";

/**
 * About: who I am beside the photograph, as it was taken; then what I do, the tools and a way to get in touch, set
 * quietly as ruled rows. The text lives in src/content/site.ts.
 */
export default function AboutView({ site = liveSite, projects = liveProjects }: ContentProps) {
  const facts: [string, React.ReactNode][] = [
    ["Based in", "India"],
    ["Status", site.availability],
    ["Email", <a key="e" href={`mailto:${site.email}`} className="break-all underline decoration-ink/30 underline-offset-4 transition-colors hover:decoration-ink">{site.email}</a>],
    ["Phone", <a key="p" href={site.phoneHref} className="underline decoration-ink/30 underline-offset-4 transition-colors hover:decoration-ink">{site.phone}</a>],
  ];
  const kinds = DISCIPLINES.filter((t) => projects.some((p) => isOfType(p, t)));

  return (
    <>
      <main className="mx-auto w-full max-w-[78rem] px-4 pb-24 pt-28 md:px-8 md:pb-32 md:pt-36">
        <h1 className="border-b border-ink pb-5 text-[clamp(3.5rem,8vw,7rem)] font-bold leading-[0.85] tracking-[-0.055em]">
          Ab<em className="font-display font-normal italic text-cobalt">out</em>
        </h1>

        <div className={`${COLUMNS} items-start pt-10`}>
          <div className="relative aspect-[4/5] w-full max-w-[24rem] overflow-hidden bg-paper-2">
            <Image
              src="/images/parv-marwaha.webp"
              alt="Parv Marwaha smiling at the camera from behind red flowers in a café"
              fill
              preload
              sizes="(max-width: 1024px) 100vw, 24rem"
              className="object-cover"
              style={{ objectPosition: "50% 70%" }}
            />
          </div>
          <div>
            <p className="text-[clamp(1.625rem,2.6vw,2.5rem)] font-semibold leading-[1.15] tracking-[-0.03em]">{site.about.lead}</p>
            {site.about.paragraphs.map((t) => (
              <p key={t} className="mt-5 max-w-[38rem] text-[1rem] leading-relaxed text-ink/70">
                {t}
              </p>
            ))}
            <dl className="mt-10 grid sm:grid-cols-2">
              {facts.map(([k, v]) => (
                <div key={k} className="border-t border-line py-4 pr-4">
                  <dt className="text-[0.75rem] uppercase text-mute">{k}</dt>
                  <dd className="mt-1 text-[0.9375rem] font-medium leading-snug">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <section className={`${COLUMNS} mt-24 border-t border-ink pt-6`} aria-label="What I do">
          <h2 className="text-[1.25rem] font-semibold tracking-tight">What I do</h2>
          <ul>
            {kinds.map((t) => (
              <li key={t} className="grid gap-1 border-b border-line pb-5 pt-5 first:pt-0 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-8">
                <h3 className="text-[1rem] font-semibold tracking-tight">{DISCIPLINE_NAMES[t]}</h3>
                <p className="max-w-[36rem] text-[0.9375rem] leading-relaxed text-ink/70">{site.about.disciplines[t]}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className={`${COLUMNS} mt-16 border-t border-ink pt-6`} aria-label="Toolkit">
          <h2 className="text-[1.25rem] font-semibold tracking-tight">Toolkit</h2>
          <div>
            <p className="text-[1.25rem] font-medium tracking-tight">{site.tools.join(" · ")}</p>
            <p className="mt-3 max-w-[36rem] text-[0.9375rem] leading-relaxed text-ink/70">{site.aiNote.short}</p>
            <div className="mt-10 flex flex-wrap items-center gap-5">
              <Cta href="/contact">Hire me</Cta>
              {site.socials.map((s) => (
                <Cta key={s.label} href={s.href} plain>{s.label}</Cta>
              ))}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter site={site} />
    </>
  );
}
