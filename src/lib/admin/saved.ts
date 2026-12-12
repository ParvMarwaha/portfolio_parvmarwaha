/** Unpublished work kept in this browser, read by both the editor and the preview. */
import { loadDrafts } from "./draft-key";
import { idbGet } from "./idb";

export type Draft = { data: Record<string, unknown> | null; baseVersion: string | null };
export type Upload = { ref: string; dataUrl: string; published?: boolean };
export type Saved = { drafts: Record<string, Draft>; uploads: Record<string, Upload> };

/** Tells an open preview, in a frame or in another tab, that a draft has changed. */
export const draftChannel = (project: string) => new BroadcastChannel(`cms-drafts:${project}`);

export const loadSaved = async (project: string, email: string) =>
  // The second place is where this site kept drafts before the master had a name for each project.
  (await loadDrafts<Saved>(project, email)) ?? (await idbGet<Saved>(`portfolio:drafts:${email}`));
