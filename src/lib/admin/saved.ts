/** Unpublished work kept in this browser, read by both the editor and the preview. */
import { loadDrafts } from "./draft-key";
import { idbGet } from "./idb";

export type Draft = { data: Record<string, unknown> | null; baseVersion: string | null };
export type Upload = { ref: string; dataUrl: string; published?: boolean };
export type Saved = { drafts: Record<string, Draft>; uploads: Record<string, Upload> };

export const loadSaved = async (project: string, email: string) =>
  // The second place is where this site kept drafts before the master had a name for each project.
  (await loadDrafts<Saved>(project, email)) ?? (await idbGet<Saved>(`portfolio:drafts:${email}`));
