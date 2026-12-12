// Everything the visitor reads that isn't a project lives in content/site.json (projects: content/projects.json).
// Edit it at /admin, or by hand. Its shape is in src/lib/content/schema.ts and is checked before every build.
import type { SiteData } from "@/lib/content/schema";
import data from "../../content/site.json";

export const toSite = (content: SiteData) => ({
  ...content,
  /** The phone number as a link: digits only, with the + of the country code. */
  phoneHref: `tel:${content.phone.replace(/[^+\d]/g, "")}`,
});
export type Site = ReturnType<typeof toSite>;

export const site = toSite(data);
