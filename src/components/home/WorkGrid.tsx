"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { projects as liveProjects, displayTitle, projectHref, projectsOpenOnBehance, isOfType, TYPES, type ContentProps, type Project, type ProjectType } from "@/content/projects";
import RemoteImage from "@/components/ui/RemoteImage";
import { Handles } from "@/components/draft/Draft";
import Cta from "@/components/ui/Cta";

type Filter = "All" | ProjectType;

/** Where each box sits on the twelve columns, repeating: uneven on purpose, like a sheet being laid out. */
const PLACES = [
  "lg:col-span-7",
  "lg:col-span-4 lg:col-start-9 lg:mt-40",
  "lg:col-span-4 lg:col-start-2",
  "lg:col-span-6 lg:col-start-7 lg:mt-24",
  "lg:col-span-5 lg:col-start-1",
  "lg:col-span-5 lg:col-start-8 lg:mt-32",
];

/**
 * One project as a selected object: its file name above, the cover in a fine rule with handles on the corners,. Pointing at it
 * moves the cover in very slightly.
 */
function Surface({ project, index }: { project: Project; index: number }) {
  const href = projectHref(project);
  const external = projectsOpenOnBehance(project);

  const body = (
    <>
      <p className="mb-3 flex justify-between gap-4 text-[0.875rem]">
        <span>{project.title.replace(/\s+/g, "_")}_{String(index + 1).padStart(2, "0")}</span>
        <span className="opacity-80">{project.type} · {project.year}</span>
      </p>
      <div className="relative">
        {/* guides: they run only into the gap round this card (24px), so they never cross a neighbour or any words */}
        {["-top-px", "-bottom-px"].map((at) => (
          <span key={at} className={`pointer-events-none absolute -left-6 -right-6 border-t border-dashed border-ink/25 ${at}`} aria-hidden />
        ))}
        {["-left-3", "-right-3"].map((at) => (
          <span key={at} className={`pointer-events-none absolute -bottom-6 -top-6 border-l border-dashed border-ink/25 ${at}`} aria-hidden />
        ))}
        <Handles className="border-ink bg-paper transition-transform duration-500 ease-out group-hover:scale-125" />
        <div data-card-image className="relative aspect-video overflow-hidden border border-ink bg-black">
          <div className="settle h-full w-full">
            <RemoteImage
              src={project.image}
              alt={`${displayTitle(project)} cover`}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-[900ms] ease-[cubic-bezier(0.7,0,0.2,1)] group-hover:scale-[1.04]"
            />
          </div>
        </div>
      </div>
      <h3 className="mt-4 text-[1.75rem] font-semibold leading-tight tracking-[-0.03em] md:text-[2.25rem]">
        {displayTitle(project)}
        {external && <span className="sr-only"> (opens Behance in a new tab)</span>}
        <span aria-hidden className="ml-2 inline-block transition-transform duration-500 ease-out group-hover:translate-x-1">{external ? "↗" : "→"}</span>
      </h3>
      <p data-card-note className="mt-1 max-w-[30rem] text-[0.875rem] leading-relaxed opacity-85">{project.summary}</p>
    </>
  );

  return (
    <div data-preview-item={project.slug}>
      {external ? (
        <a href={href} target="_blank" rel="noopener noreferrer" className="group block">
          {body}
        </a>
      ) : (
        <Link href={href} className="group block">
          {body}
        </Link>
      )}
    </div>
  );
}

/** All the work as frames on the canvas, with page-tab style filters. The words in the intro can pick a filter too. */
export default function WorkGrid({ projects = liveProjects }: ContentProps) {
  // Only the kinds there is work for (no empty filter).
  const filters: Filter[] = ["All", ...TYPES.filter((t) => projects.some((p) => isOfType(p, t)))];
  const [filter, setFilter] = useState<Filter>("All");
  const rows = projects.filter((p) => filter === "All" || isOfType(p, filter));

  useEffect(() => {
    const onFilter = (e: Event) => setFilter((e as CustomEvent<ProjectType>).detail);
    window.addEventListener("pm:filter", onFilter);
    return () => window.removeEventListener("pm:filter", onFilter);
  }, []);

  return (
    <section id="work" className="scroll-mt-16 overflow-hidden border-t border-ink bg-paper-2 px-4 py-20 text-ink md:px-6 md:py-32" aria-label="Work">
      <div className="relative z-10 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
        <h2 className="text-[clamp(3.5rem,10vw,10rem)] font-bold leading-[0.85] tracking-[-0.06em]">
          Selected<br />work<sup className="ml-2 text-[0.2em] font-medium tracking-normal">({String(projects.length).padStart(2, "0")})</sup>
        </h2>
        <div className="flex flex-wrap gap-px" role="group" aria-label="Filter by type">
          {filters.map((f) => {
            const n = f === "All" ? projects.length : projects.filter((p) => isOfType(p, f)).length;
            const on = filter === f;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                aria-pressed={on}
                className={`border border-ink px-4 py-2 text-[0.8125rem] font-medium transition-colors ${on ? "bg-ink text-paper" : "hover:bg-ink/10"}`}
              >
                {f}
                <sup className="ml-1 text-[0.625rem]">{n}</sup>
              </button>
            );
          })}
        </div>
      </div>

      <motion.ul layout className="mt-20 grid gap-y-20 lg:grid-cols-12 lg:items-start lg:gap-x-6 lg:gap-y-28">
        <AnimatePresence mode="popLayout">
          {rows.map((p, index) => (
            <motion.li
              key={p.slug}
              layout
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.6, ease: [0.2, 0.9, 0.2, 1] }}
              className={PLACES[index % PLACES.length]}
            >
              <Surface project={p} index={projects.indexOf(p)} />
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>

      <div className="relative z-10 mt-24">
        <Cta href="/work" plain>View as a list</Cta>
      </div>
    </section>
  );
}
