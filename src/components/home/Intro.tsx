"use client";

import { projects as liveProjects, isOfType, type ContentProps, type Project, type ProjectType } from "@/content/projects";
import { site as liveSite } from "@/content/site";
import { getLenis, rem } from "@/utils/lenis";
import { Handles } from "@/components/draft/Draft";

/** A kind of work inside the sentence: pick it and the work above is filtered to it. */
function Layer({ type, projects, children }: { type: ProjectType; projects: Project[]; children: React.ReactNode }) {
  const n = projects.filter((p) => isOfType(p, type)).length;
  const show = () => {
    window.dispatchEvent(new CustomEvent<ProjectType>("pm:filter", { detail: type }));
    const el = document.getElementById("work");
    if (!el) return;
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(el, { offset: -rem(64), duration: 1.4 });
    else el.scrollIntoView({ behavior: "smooth" });
  };
  return (
    <button type="button" onClick={show} title={`${n} ${n === 1 ? "project" : "projects"}`} className="group/layer relative text-cobalt">
      {children}
      <span className="pointer-events-none absolute -inset-x-1 inset-y-0 border border-cobalt opacity-0 transition-opacity group-hover/layer:opacity-100 group-focus-visible/layer:opacity-100" aria-hidden>
        <Handles className="border-cobalt bg-paper" />
      </span>
    </button>
  );
}

/** The words in the sentence that filter the work (the CMS makes sure they stay in it: INTRO_WORDS in lib/content/schema). */
const LAYERS: Record<string, ProjectType> = { interfaces: "UI/UX", identities: "Branding", experiences: "Motion" };

export default function Intro({ site = liveSite, projects = liveProjects }: ContentProps) {
  const facts: [string, React.ReactNode][] = [
    ["Works in", site.tools.join(", ")],
    ["Based in", "India"],
    ["Status", site.availability],
    [
      "Say hi",
      <a key="e" href={`mailto:${site.email}`} className="break-all underline decoration-ink/30 underline-offset-4 transition-colors hover:decoration-vermilion" data-cursor-label="Email">
        {site.email}
      </a>,
    ],
  ];
  return (
    <section className="px-4 py-24 md:px-6 md:py-40" aria-label="About me">
      <p className="max-w-[78rem] text-[clamp(2.25rem,5.6vw,6rem)] font-semibold leading-[1.02] tracking-[-0.045em]">
        {/* site.intro, word by word so it can light up, with the kinds of work as links */}
        {site.intro.split(/(\s+)/).map((token, i) => {
          if (!token.trim()) return token;
          const [, word, rest] = token.match(/^([A-Za-z]*)(.*)$/)!;
          return (
            <span key={i} className="lit" style={{ "--i": i / 2 } as React.CSSProperties}>
              {word === "designer" ? (
                <em className="font-display font-normal italic">{word}</em>
              ) : word in LAYERS ? (
                <Layer type={LAYERS[word]} projects={projects}>{word}</Layer>
              ) : (
                word
              )}
              {rest}
            </span>
          );
        })}
      </p>
      <dl className="mt-16 grid border-t border-ink sm:grid-cols-2 lg:grid-cols-4">
        {facts.map(([k, v]) => (
          <div key={k} className="border-b border-line py-4 pr-4">
            <dt className="text-[0.75rem] uppercase text-mute">{k}</dt>
            <dd className="mt-1 text-[0.9375rem] font-medium leading-snug">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
