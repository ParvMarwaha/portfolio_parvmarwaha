/** The website's content with unpublished work laid over it. Never used for publishing. */
import { toSite } from "@/content/site";
import type { Project } from "@/content/projects";
import type { Saved } from "@/lib/admin/saved";
import { nameIssues, parseFile, validateContent } from "./format";
import { contentPath } from "./paths";
import type { ProjectData, SiteData } from "./schema";

export type Files = { path: string; text: string }[];

const PLACEHOLDER = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 9"><rect width="16" height="9" fill="#dcdce3"/><text x="8" y="4.8" font-family="sans-serif" font-size=".7" text-anchor="middle" fill="#6d6b78">Cover picture goes here</text></svg>')}`;

/** Swaps addresses of pictures that are not on the website yet for the copies held in this browser. */
function withDraftImages<T>(value: T, uploads: Saved["uploads"]): T {
  if (typeof value === "string") return (uploads[value]?.dataUrl ?? value) as T;
  if (Array.isArray(value)) return value.map((v) => withDraftImages(v, uploads)) as T;
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, withDraftImages(v, uploads)])) as T;
  return value;
}

/** Empty lines are dropped when publishing, so they are left out here too. */
const filled = (lines: string[]) => lines.map((l) => l.trim()).filter(Boolean);

export function previewContent(files: Files, saved: Saved | undefined) {
  const missing: string[] = [];
  function read<T>(path: string): T {
    const draft = saved?.drafts[path]?.data;
    const file = files.find((f) => f.path === path);
    if (!draft && !file) throw new Error(`${path} is missing`);
    const data = draft ?? parseFile(path, file!.text);
    const result = validateContent(path, data);
    if (!result.ok) missing.push(...nameIssues(path, data, result.issues).map((i) => i.message));
    return withDraftImages(structuredClone(data) as T, saved?.uploads ?? {});
  }

  const site = read<SiteData>(contentPath.site);
  site.tools = filled(site.tools);
  site.about.paragraphs = filled(site.about.paragraphs);

  const all = read<{ projects: ProjectData[] }>(contentPath.projects).projects.map((p) => ({
    ...p,
    // Stand-ins for what is still empty in a project being written.
    image: p.image || PLACEHOLDER,
    summary: p.summary || "Add a summary.",
    tools: filled(p.tools),
    fields: filled(p.fields),
    kind: p.kind?.trim(),
  })) as Project[];
  return { site: toSite(site), all, projects: all.filter((p) => !p.hidden), missing };
}
