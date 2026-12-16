import Image from "next/image";
import Link from "next/link";
import SiteFooter from "@/components/SiteFooter";
import Cta from "@/components/ui/Cta";
import { site as liveSite } from "@/content/site";
import type { ContentProps } from "@/content/projects";
import { NOW, HISTORY } from "@/content/resume";

/** Every part of the page: a small heading on the left, its content on the right, a fine rule above. */
const PART = "grid gap-x-12 gap-y-6 border-t border-line py-14 md:grid-cols-[14rem_minmax(0,1fr)] md:py-20";
const H2 = "text-[1.125rem] font-semibold tracking-tight";
const LINK = "text-[0.9375rem] font-medium underline decoration-ink/30 underline-offset-8 hover:decoration-ink";

/**
 * About: who I am beside the photograph (as it was taken), where I work now, where I have been and how far I take a design. The history comes from the résumé (content/resume.ts).
 */
export default function AboutView({ site = liveSite }: ContentProps) {
  return (
    <>
      <main className="mx-auto w-full max-w-[72rem] px-4 pb-10 pt-28 md:px-8 md:pt-36">
        <section className="grid gap-10 pb-16 md:pb-24 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-end lg:gap-20" aria-label="Who I am">
          <div>
            <h1 className="text-[clamp(3rem,7vw,6rem)] font-semibold leading-[0.95] tracking-[-0.045em]">
              Parv <span className="text-cobalt">Marwaha</span>
            </h1>
            <p className="mt-10 max-w-[36rem] text-[clamp(1.25rem,1.9vw,1.625rem)] font-medium leading-[1.35] tracking-[-0.015em]">{site.about.lead}</p>
            {site.about.paragraphs.map((t) => (
              <p key={t} className="mt-4 max-w-[36rem] text-[1rem] leading-relaxed text-mute">
                {t}
              </p>
            ))}
          </div>
          <div className="relative aspect-[4/5] w-full max-w-[22rem] overflow-hidden bg-paper-2">
            <Image
              src="/images/parv-marwaha.webp"
              alt="Parv Marwaha smiling at the camera from behind red flowers in a café"
              fill
              preload
              sizes="(max-width: 1024px) 100vw, 22rem"
              className="object-cover"
              style={{ objectPosition: "50% 70%" }}
            />
          </div>
        </section>

        <section className={PART} aria-label="What I am doing now">
          <h2 className={`${H2} flex h-fit items-center gap-2.5`}>
            <span className="h-2 w-2 rounded-full bg-vermilion" />
            Right now
          </h2>
          <div>
            <p className="text-[clamp(1.5rem,2.6vw,2.25rem)] font-semibold leading-[1.15] tracking-[-0.025em]">
              {NOW.role} at {NOW.place}
            </p>
            <p className="mt-2 text-[0.875rem] text-mute">
              Since {NOW.since} · {NOW.detail}
            </p>
            <p className="mt-5 max-w-[38rem] text-[1rem] leading-relaxed text-ink/75">{NOW.text}</p>
          </div>
        </section>

        <section className={PART} aria-label="Where I have been">
          <h2 className={H2}>Experience and study</h2>
          <ol>
            {HISTORY.map((h) => (
              <li key={h.what} className="grid gap-1 border-b border-line py-5 first:pt-0 last:border-b-0 last:pb-0 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-8">
                <p className="text-[0.875rem] tabular-nums text-mute">{h.when}</p>
                <div>
                  <h3 className="text-[1.0625rem] font-semibold tracking-tight">{h.what}</h3>
                  <p className="text-[0.9375rem] text-ink/75">{h.where}</p>
                  <p className="mt-1 text-[0.875rem] text-mute">{h.note}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className={PART} aria-label="Past the mockup">
          <h2 className={H2}>Past the mockup</h2>
          <div>
            <p className="max-w-[38rem] text-[clamp(1.5rem,2.6vw,2.25rem)] font-semibold leading-[1.15] tracking-[-0.025em]">{site.aiNote.short}</p>
            <p className="mt-5 max-w-[38rem] text-[1rem] leading-relaxed text-ink/75">{site.aiNote.long}</p>
            <ul className="mt-6 flex flex-wrap gap-x-8 gap-y-3">
              {[
                ["Varnmala", "/work/varnmala"],
                ["Noto", "/work/noto"],
                ["Play in the Lab", "/lab"],
              ].map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className={LINK}>
                    {label} →
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-5">
              <Cta href={site.resume.href} download={site.resume.file}>Download resume</Cta>
              {site.socials.map((s) => (
                <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className={LINK}>
                  {s.label} ↗
                </a>
              ))}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter site={site} />
    </>
  );
}
