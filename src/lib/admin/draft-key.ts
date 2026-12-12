/**
 * Where this browser keeps unpublished work. The project name keeps sites apart
 * on localhost, where they all share one browser storage.
 */
import { idbGet } from "./idb";

export const draftKey = (project: string, email: string) => `drafts:${project}:${email}`;

export async function loadDrafts<T>(project: string, email: string): Promise<T | undefined> {
  const saved = await idbGet<T>(draftKey(project, email));
  // Work saved before drafts were kept per project. A live site has storage to itself.
  if (saved || process.env.NODE_ENV !== "production") return saved;
  return idbGet<T>(`drafts:${email}`);
}
