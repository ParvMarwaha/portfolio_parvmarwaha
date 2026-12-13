import Link from "next/link";
import { site as liveSite } from "@/content/site";
import type { ContentProps } from "@/content/projects";
import { Construction, Ticker } from "@/components/draft/Draft";
import Cta from "@/components/ui/Cta";

/**
 * The one footer: a blue band of small print, then a black sheet with a circle set out on it and how to hire me in
 * the middle. `cta={false}` drops the hiring part (the contact page already is one).
 */
export default function SiteFooter({ cta = true, site = liveSite }: { cta?: boolean } & Pick<ContentProps, "site">) {
  const link = "text-white/70 transition-colors hover:text-white";
  return (
    <footer aria-label="Contact and site links" className="mt-auto">
      <div className="bg-cobalt py-4 text-white">
        <Ticker items={["Let's work together", site.email, site.availability, `${site.name} © 2026`, "Designer"]} />
      </div>
      <div className="relative overflow-hidden bg-[#0b0b0d] text-white">
        {cta && (
          <div className="relative flex min-h-[44rem] flex-col items-center justify-center px-4 py-28 text-center">
            <Construction className="pointer-events-none absolute left-1/2 top-1/2 h-[92%] -translate-x-1/2 -translate-y-1/2 overflow-visible text-white/25" />
            <div className="relative">
              <h2 className="text-[clamp(3rem,8vw,7.5rem)] font-semibold leading-[0.92] tracking-[-0.055em]">
                Let&apos;s work<br /><em className="font-display font-normal italic">together.</em>
              </h2>
              <a href={`mailto:${site.email}`} className="mt-8 inline-block break-all text-[1.125rem] underline decoration-white/40 underline-offset-8 hover:decoration-vermilion md:text-[1.375rem]">
                {site.email}
              </a>
              <div className="mt-10 flex flex-wrap items-center justify-center gap-5">
                <Cta href="/contact" dark>Hire me</Cta>
                {site.socials.map((s) => (
                  <Cta key={s.label} href={s.href} plain dark>{s.label}</Cta>
                ))}
              </div>
            </div>
          </div>
        )}
        <div className="relative flex flex-col gap-4 border-t border-white/20 px-4 py-6 text-[0.8125rem] md:flex-row md:justify-between md:px-6">
          <span className="text-white/70">2026 © {site.name}</span>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/" className={link}>Home</Link>
            <Link href="/lab" className={link}>Lab</Link>
            <Link href="/work" className={link}>Index</Link>
            <Link href="/play" className={link}>Off hours</Link>
            {!cta &&
              site.socials.map((s) => (
                <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className={link}>
                  {s.label}
                </a>
              ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
