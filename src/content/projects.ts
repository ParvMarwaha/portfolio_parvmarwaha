// Real projects, taken from Parv's Behance profile (titles, dates, tools, fields and images).
import type { Site } from "./site";
import data from "../../content/projects.json";

export type ProjectType = "UI/UX" | "Branding" | "Motion" | "Illustration" | "Others";
/** The four things I do; "Others" only exists as a filter for work that fits none of them. */
export type Discipline = Exclude<ProjectType, "Others">;

export interface Person {
  name: string;
}

export interface Project {
  slug: string;
  /** "sparq" in "sparq // brand identity" */
  title: string;
  /** "brand identity" in "sparq // brand identity" */
  kind?: string;
  type: ProjectType;
  year: number;
  published: string;
  summary: string;
  /** A colour taken from the cover, used for small accents (number, hover pill). */
  accent: string;
  tools: string[];
  fields: string[];
  /** Cover, shown on the canvas and as the hero of the case study. */
  image: string;
  /** The rest of the images, in order. */
  gallery: string[];
  vimeo?: string;
  prototype?: string;
  /** Not shown on the site for now; kept so the credit is not lost. */
  team?: Person[];
  /** This project's own page on Behance. Work that is not on Behance opens its page on this site instead. */
  behance?: string;
  /** Has its own case study on this site, so it opens here even though it is also on Behance. */
  page?: boolean;
  /** Other kinds it also counts as in the filters ("Branding" for a project that is mostly UI/UX). */
  also?: ProjectType[];
  /** Kept in the file but left off the website. */
  hidden?: boolean;
}

// The list itself is content/projects.json: edit it at /admin, or by hand. Order matters: it is the order on the
// site and the canvas (slots: wide, square, wide, tall, wide, square, wide, wide). Images are full Behance CDN
// addresses, or files in public/images and public/uploads.
export const projects = (data.projects as unknown as Project[]).filter((p) => !p.hidden);

/**
 * Where a click on a project goes. For now every project opens its own Behance page, in a new tab. Once the real
 * project pictures are in, set this to "pages" and the site's own case studies (/work/[slug]) open again.
 */
export const PROJECT_LINKS: "behance" | "pages" = "behance";
/** Whether this project's link leaves the site (a Behance page in a new tab). */
export const projectsOpenOnBehance = (p: Project) => PROJECT_LINKS === "behance" && !!p.behance && !p.page;
export const projectHref = (p: Project) => (projectsOpenOnBehance(p) && p.behance ? p.behance : `/work/${p.slug}`);
/** New-tab attributes for a link that leaves the site; nothing for one that stays. */
export const linkTarget = (p: Project) => (projectsOpenOnBehance(p) ? ({ target: "_blank", rel: "noopener noreferrer" } as const) : {});
/** Whether a project shows up under a filter (its own kind, or one it also counts as). */
export const isOfType = (p: Project, t: ProjectType) => p.type === t || !!p.also?.includes(t);

export const TYPES: ProjectType[] = ["UI/UX", "Branding", "Motion", "Illustration", "Others"];
export const DISCIPLINES: Discipline[] = ["UI/UX", "Branding", "Motion", "Illustration"];

export const pad2 = (n: number) => String(n).padStart(2, "0");
export const numberOf = (p: Project, list = projects) => pad2(list.indexOf(p) + 1);
export const displayTitle = (p: Project) => (p.kind ? `${p.title} // ${p.kind}` : p.title);
export const getProject = (slug: string) => projects.find((p) => p.slug === slug);
export const nextOf = (slug: string, list = projects) => {
  const i = list.findIndex((p) => p.slug === slug);
  return list[(i + 1) % list.length];
};

/** Page components read the live content by default; the admin's preview hands them unpublished content instead. */
export type ContentProps = { site?: Site; projects?: Project[] };
