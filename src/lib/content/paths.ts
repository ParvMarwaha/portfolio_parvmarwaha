/** Every content file the CMS may read or write. Anything else is rejected. */
export type ContentKind = "site" | "projects";

export const contentPath = { site: "content/site.json", projects: "content/projects.json" } as const;

export function describePath(path: string): { kind: ContentKind; slug: string } | null {
  const entry = (Object.entries(contentPath) as [ContentKind, string][]).find(([, file]) => file === path);
  return entry ? { kind: entry[0], slug: entry[0] } : null;
}
