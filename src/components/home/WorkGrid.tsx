"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { projects as liveProjects, displayTitle, projectHref, projectsOpenOnBehance, isOfType, TYPES, type ContentProps, type Project, type ProjectType } from "@/content/projects";
import RemoteImage from "@/components/ui/RemoteImage";
import Cta from "@/components/ui/Cta";

type Filter = "All" | ProjectType;

/** The sideways reel is for a mouse on a wide screen; everyone else gets the same posters one under another. */
const REEL = "(min-width: 1024px) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

/** One project: the cover as it is, large, with its name under it. */
function Poster({ project }: { project: Project }) {
  const href = projectHref(project);
  const external = projectsOpenOnBehance(project);
  const body = (
    <>
      <div data-card-image className="relative aspect-video overflow-hidden bg-[#0C0C0C]">
        <RemoteImage src={project.image} alt={`${displayTitle(project)} cover`} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]" />
      </div>
      <div className="mt-4 flex items-baseline justify-between gap-6">
        <h3 className="text-[1.25rem] font-semibold leading-tight tracking-[-0.02em] md:text-[1.5rem]">
          {displayTitle(project)}
          {external && <span className="sr-only"> (opens Behance in a new tab)</span>}
          <span aria-hidden className="ml-2 inline-block text-mute transition-transform duration-500 ease-out group-hover:translate-x-1">
            {external ? "↗" : "→"}
          </span>
        </h3>
        <p className="shrink-0 text-[0.8125rem] text-mute">
          {project.type} · {project.year}
        </p>
      </div>
      <p data-card-note className="mt-1 line-clamp-2 max-w-[34rem] text-[0.875rem] leading-snug text-mute">
        {project.summary}
      </p>
    </>
  );
  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className="group block">
      {body}
    </a>
  ) : (
    <Link href={href} className="group block">
      {body}
    </Link>
  );
}

/**
 * All the work, as a reel of posters: scrolling down the page moves them sideways. The words in the intro can pick a
 * filter too.
 */
export default function WorkGrid({ projects = liveProjects }: ContentProps) {
  // Only the kinds there is work for (no empty filter).
  const filters: Filter[] = ["All", ...TYPES.filter((t) => projects.some((p) => isOfType(p, t)))];
  const [filter, setFilter] = useState<Filter>("All");
  const [reel, setReel] = useState(false);
  const [travel, setTravel] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const rows = projects.filter((p) => filter === "All" || isOfType(p, filter));

  useEffect(() => {
    const onFilter = (e: Event) => setFilter((e as CustomEvent<ProjectType>).detail);
    window.addEventListener("pm:filter", onFilter);
    return () => window.removeEventListener("pm:filter", onFilter);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia(REEL);
    const set = () => setReel(mq.matches);
    set();
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);

  // How far the reel has to run, and where it is for this scroll position.
  const place = useCallback(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;
    if (!reel) {
      track.style.translate = "";
      return;
    }
    const run = Math.max(0, track.scrollWidth - track.clientWidth);
    const p = run ? Math.min(1, Math.max(0, -section.getBoundingClientRect().top / run)) : 0;
    track.style.translate = `${-p * run}px 0`;
    if (barRef.current) barRef.current.style.scale = `${p} 1`;
    setTravel(run);
  }, [reel]);

  useEffect(() => {
    place();
    window.addEventListener("scroll", place, { passive: true });
    const ro = new ResizeObserver(place);
    if (trackRef.current) ro.observe(trackRef.current);
    return () => {
      window.removeEventListener("scroll", place);
      ro.disconnect();
    };
  }, [place, filter, rows.length]);

  // A poster reached with the keyboard is brought into view by scrolling the page to it.
  const reveal = (e: React.FocusEvent<HTMLLIElement>) => {
    const section = sectionRef.current;
    if (!reel || !section || !e.currentTarget.querySelector(":focus-visible")) return;
    const top = section.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + Math.min(travel, Math.max(0, e.currentTarget.offsetLeft - 32)) });
  };

  return (
    <section ref={sectionRef} id="work" className="scroll-mt-16 bg-paper-2" style={reel ? { height: `calc(100svh + ${travel}px)` } : undefined} aria-label="Work">
      <div className={reel ? "sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden pt-16" : "py-16"}>
        <div className="flex flex-wrap items-end justify-between gap-4 px-4 md:px-6">
          <h2 className="text-[clamp(2rem,3.6vw,3.25rem)] font-semibold leading-none tracking-[-0.035em]">Selected work</h2>
          <div className="flex flex-wrap gap-x-6 gap-y-2" role="group" aria-label="Filter by type">
            {filters.map((f) => {
              const n = f === "All" ? projects.length : projects.filter((p) => isOfType(p, f)).length;
              const on = filter === f;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => {
                    setFilter(f);
                    // Start the new set from its first poster.
                    const el = sectionRef.current;
                    if (reel && el && el.getBoundingClientRect().top < 0) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY });
                  }}
                  aria-pressed={on}
                  className={`text-[0.875rem] transition-colors hover:text-ink ${on ? "font-medium text-ink underline decoration-vermilion decoration-2 underline-offset-8" : "text-mute"}`}
                >
                  {f}
                  <sup className="ml-0.5 text-[0.625rem]">{n}</sup>
                </button>
              );
            })}
          </div>
        </div>

        <ul ref={trackRef} className={reel ? "mt-10 flex items-start gap-8 px-6 pb-2" : "mt-10 flex flex-col gap-12 px-4 md:px-6"}>
          {rows.map((p) => (
            <li key={p.slug} data-preview-item={p.slug} onFocus={reveal} className={reel ? "shrink-0" : "mx-auto w-full max-w-[46rem]"} style={reel ? { width: "min(56vw, max(26rem, calc((100svh - 22rem) * 1.78)))" } : undefined}>
              <Poster project={p} />
            </li>
          ))}
          <li className={reel ? "flex shrink-0 items-center self-stretch px-8" : "mx-auto"}>
            <Cta href="/work">View as a list</Cta>
          </li>
        </ul>

        {reel && (
          <div aria-hidden className="mx-6 mt-8 h-px bg-ink/15">
            <span ref={barRef} className="block h-full origin-left bg-ink" style={{ scale: "0 1" }} />
          </div>
        )}
      </div>
    </section>
  );
}
