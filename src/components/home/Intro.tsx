"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { projects as liveProjects, isOfType, type ContentProps, type Project, type ProjectType } from "@/content/projects";
import { site as liveSite } from "@/content/site";
import RemoteImage from "@/components/ui/RemoteImage";
import { getLenis, rem } from "@/utils/lenis";

/** The words in the sentence that filter the work (the CMS makes sure they stay in it: INTRO_WORDS in lib/content/schema). */
const LAYERS: Record<string, { type: ProjectType; tone: string }> = {
  interfaces: { type: "UI/UX", tone: "text-cobalt" },
  identities: { type: "Branding", tone: "text-cobalt" },
  experiences: { type: "Motion", tone: "text-cobalt" },
};

const PILL = "relative mx-[0.14em] inline-block h-[0.78em] w-[1.4em] overflow-hidden rounded-full align-[-0.05em] transition-[scale] duration-500 ease-out";

/** A kind of work inside the sentence: a slab of its colour, with its covers flicking past in a pill beside it. */
function Layer({ word, projects, turn }: { word: string; projects: Project[]; turn: number }) {
  const { type, tone } = LAYERS[word];
  const work = projects.filter((p) => isOfType(p, type));
  const show = () => {
    window.dispatchEvent(new CustomEvent<ProjectType>("pm:filter", { detail: type }));
    const el = document.getElementById("work");
    if (!el) return;
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(el, { offset: -rem(64), duration: 1.4 });
    else el.scrollIntoView({ behavior: "smooth" });
  };
  return (
    <button type="button" onClick={show} title={`See the ${type} work`} className="group whitespace-nowrap">
      <span className={`underline decoration-transparent decoration-[0.05em] underline-offset-[0.14em] transition-colors duration-300 group-hover:decoration-current ${tone}`}>{word}</span>
      {work.length > 0 && (
        <span aria-hidden className={`${PILL} group-hover:scale-[1.15] group-focus-visible:scale-[1.15]`}>
          {work.map((p, i) => (
            <RemoteImage key={p.slug} src={p.image} alt="" className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${i <= turn % work.length ? "opacity-100" : "opacity-0"}`} />
          ))}
        </span>
      )}
    </button>
  );
}

/** Who I am, as one sentence as big as the screen will take, with the work and my face set into the words. */
export default function Intro({ site = liveSite, projects = liveProjects }: ContentProps) {
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => setTurn((n) => n + 1), 1500);
    return () => window.clearInterval(t);
  }, []);

  return (
    <section className="bg-paper px-4 py-28 md:px-6 md:py-44" aria-label="About me">
      <p className="mx-auto max-w-[68rem] text-center text-[clamp(2rem,4.3vw,4.25rem)] font-medium leading-[1.22] tracking-[-0.03em]">
        {site.intro.split(/(\s+)/).map((token, i) => {
          if (!token.trim()) return token;
          const [, word, rest] = token.match(/^([A-Za-z']*)(.*)$/)!;
          return (
            <span key={i} className="lit" style={{ "--i": i / 2 } as React.CSSProperties}>
              {word in LAYERS ? <Layer word={word} projects={projects} turn={turn} /> : word}
              {rest}
              {word === "Parv" && (
                <span aria-hidden className={`${PILL} w-[1.1em]`}>
                  <Image src="/images/parv-marwaha.webp" alt="" fill sizes="10rem" className="object-cover" style={{ objectPosition: "54% 66%", scale: "2.4", transformOrigin: "54% 66%" }} />
                </span>
              )}
            </span>
          );
        })}
      </p>
      <p className="mt-12 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-[0.9375rem] text-mute">
        <span>Based in India</span>
        <span>{site.availability}</span>
        <a href={`mailto:${site.email}`} className="text-ink underline decoration-ink/30 underline-offset-4 transition-colors hover:decoration-ink">
          {site.email}
        </a>
      </p>
    </section>
  );
}
