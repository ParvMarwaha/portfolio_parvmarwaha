/** The shape of the site's content, checked in the admin, before a publish and before every build. */
import { z } from "zod";

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Images uploaded in the admin, kept in public/uploads. */
export const UPLOAD_PATTERN = /^\/uploads\/[a-z0-9][a-z0-9._-]*\.(?:webp|jpg|jpeg|png|avif)$/;
/** Internal paths, anchors, web, email and phone links. Blocks `javascript:` and friends. */
export const HREF_PATTERN = /^(?:\/(?!\/)|#|https?:\/\/|mailto:|tel:)\S*$/i;
/** An upload, a picture that shipped with the site (public/images), or one on Behance's image server. */
export const IMAGE_PATTERN = /^(?:\/(?:images|uploads)\/(?!.*\.\.)[\w./-]+\.(?:webp|jpe?g|png|gif|avif)|https:\/\/\S+)$/;

/** Used by the shared image field. This site stores plain addresses and writes its own descriptions. */
export type ImageRef = { src: string; alt: string };

/** Projects with a hand-built case study: the code looks them up by these names. */
export const STORY_SLUGS = ["roots-foundation", "varnmala", "noto"];
/** The sticker page shows the first eight projects by position. */
export const MIN_PROJECTS = 8;
/** Varnmala's case study uses pictures 10 and 12 of its gallery by position. */
export const VARNMALA_GALLERY = { length: 12, wireframes: 9, screens: 11 };
/** These words in the home sentence are the clickable filters for the work below. */
export const INTRO_WORDS = ["interfaces", "identities", "experiences"] as const;
export const PROJECT_TYPES = ["UI/UX", "Branding", "Motion", "Illustration", "Others"] as const;

const text = (label: string, max = 300) => z.string().trim().min(1, `${label} is required`).max(max, `${label} is too long`);
const image = z.string().regex(IMAGE_PATTERN, "Please upload an image");
const href = z.string().trim().regex(HREF_PATTERN, "Start with https:// (or / for a page on this site)");
const optionalUrl = z.union([z.literal(""), z.string().trim().regex(/^https:\/\/\S+$/, "Paste a full https:// address")]).optional();
/** Typed one per line; empty lines are dropped. */
const lines = (message: string) =>
  z
    .array(z.string())
    .transform((list) => list.map((line) => line.trim()).filter(Boolean))
    .refine((list) => list.length > 0, message);

export const siteSchema = z.object({
  name: text("Name", 80),
  role: text("Role", 80),
  title: text("Browser title", 120),
  description: text("Search description", 300),
  email: z.email("Enter a valid email address"),
  phone: z.string().trim().regex(/^\+?\d[\d\s-]{6,20}$/, "Use digits, with the country code first, like +91 98765 43210"),
  resume: z.object({ href, file: text("Download name", 80) }),
  socials: z.array(z.object({ label: text("Name", 40), href })).max(8, "Keep it to 8 links"),
  availability: text("Availability", 80),
  coverLine: text("Line on the cover", 160),
  intro: text("Introduction", 400).refine(
    (value) => INTRO_WORDS.every((word) => new RegExp(`\\b${word}\\b`).test(value)),
    `Keep the words ${INTRO_WORDS.join(", ")} (small letters): they are the clickable filters`,
  ),
  tools: lines("Add at least one tool"),
  aiNote: z.object({ short: text("Note about AI", 400), long: text("Long note", 1000) }),
  about: z.object({
    lead: text("Opening line", 500),
    paragraphs: lines("Write at least one paragraph"),
    disciplines: z.object({
      "UI/UX": text("UI/UX design", 600),
      Branding: text("Brand identity", 600),
      Motion: text("Motion graphics", 600),
      Illustration: text("Illustration", 600),
    }),
  }),
  hireComment: text("Hire comment", 200),
});

export const projectSchema = z.object({
  slug: z.string().max(80).regex(SLUG_PATTERN, "Use lowercase letters, numbers and dashes only"),
  page: z.boolean().optional(),
  behance: optionalUrl,
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Pick a colour"),
  title: text("Title", 80),
  kind: z.string().trim().max(80, "Too long").optional(),
  type: z.enum(PROJECT_TYPES, { error: "Choose a type" }),
  also: z.array(z.enum(PROJECT_TYPES)).optional(),
  year: z.number({ error: "Enter a year" }).int("Enter a whole year").min(1900, "Check the year").max(2200, "Check the year"),
  published: text("Published", 40),
  summary: text("Summary", 600),
  tools: lines("Add at least one tool"),
  fields: lines("Add at least one field"),
  image,
  gallery: z.array(image).max(60, "Keep it to 60 pictures"),
  vimeo: z.union([z.literal(""), z.string().trim().regex(/^\d+$/, "Only the number from the Vimeo address")]).optional(),
  prototype: optionalUrl,
  team: z.array(z.object({ name: text("Name", 80) })).optional(),
  /** Saved in the repository but left off the website. */
  hidden: z.boolean().optional(),
});

export const projectsSchema = z.object({
  projects: z.array(projectSchema).superRefine((list, context) => {
    const fail = (message: string, path: (string | number)[] = []) => context.addIssue({ code: "custom", message, path });
    if (list.filter((p) => !p.hidden).length < MIN_PROJECTS) {
      fail(`Keep at least ${MIN_PROJECTS} projects visible: parts of the website are built for that many`);
    }
    const seen = new Set<string>();
    list.forEach((project, index) => {
      if (seen.has(project.slug)) fail("Two projects share this web address", [index, "slug"]);
      seen.add(project.slug);
      if (STORY_SLUGS.includes(project.slug) && project.hidden) fail("This project has its own case study and cannot be hidden", [index, "hidden"]);
      if (project.slug === "varnmala" && project.gallery.length !== VARNMALA_GALLERY.length) {
        fail(`Varnmala's case study needs its ${VARNMALA_GALLERY.length} pictures. Replace one instead of adding or removing`, [index, "gallery"]);
      }
    });
    for (const slug of STORY_SLUGS) {
      if (!seen.has(slug)) fail(`The "${slug}" project has its own case study and cannot be removed`);
    }
  }),
});

export type SiteData = z.infer<typeof siteSchema>;
export type ProjectData = z.infer<typeof projectSchema>;
