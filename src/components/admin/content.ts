/** Turns files into the words and links a non-technical person understands. */
import { contentPath, describePath } from "@/lib/content/paths";
import { isStory } from "@/lib/admin/fields";
import type { Data } from "./AdminProvider";

/** The projects inside content/projects.json, in the order the website shows them. */
export const projectsIn = (data: Data | null) => (data?.projects as Data[] | undefined) ?? [];
export const canDelete = (slug: string) => !isStory(slug);

/** Where a file is edited in the admin. */
export const adminLink = (path: string) => (path === contentPath.projects ? "/admin/projects" : path === contentPath.site ? "/admin/text" : "/admin");

const names = { projects: "Projects", site: "Text & contact" };
export const nameOf: (path: string, data?: Data | null) => string = (path) => {
  const info = describePath(path);
  return info ? names[info.kind] : path;
};

/** Every picture address used anywhere in a piece of content. */
export function imagesIn(value: unknown, found: string[] = []): string[] {
  if (typeof value === "string") {
    if (/^\/(?:uploads|images)\//.test(value)) found.push(value);
  } else if (value && typeof value === "object") Object.values(value).forEach((v) => imagesIn(v, found));
  return found;
}
