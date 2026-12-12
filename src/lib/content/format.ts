/** Converts between file text and data objects. Safe to run in the browser. */
import { z } from "zod";
import { describePath, type ContentKind } from "./paths";
import { projectsSchema, siteSchema } from "./schema";

export const schemaFor: Record<ContentKind, z.ZodType> = { site: siteSchema, projects: projectsSchema };

/** Parses raw file text. Throws with a readable message when the file is broken. */
export function parseFile(path: string, text: string): unknown {
  if (!describePath(path)) throw new Error(`${path}: not a content file`);
  return JSON.parse(text);
}

export function serializeFile(_path: string, data: unknown): string {
  return JSON.stringify(data, null, 2) + "\n";
}

export type FieldIssue = { field: string; message: string };

export function toIssues(error: z.ZodError): FieldIssue[] {
  return error.issues.map((issue) => ({ field: issue.path.join("."), message: issue.message }));
}

/** Strict validation used before anything is published. */
export function validateContent(path: string, data: unknown): { ok: true; data: unknown } | { ok: false; issues: FieldIssue[] } {
  const info = describePath(path);
  if (!info) return { ok: false, issues: [{ field: "", message: "This file cannot be edited" }] };
  const result = schemaFor[info.kind].safeParse(data);
  return result.success ? { ok: true, data: result.data } : { ok: false, issues: toIssues(result.error) };
}

/** Says which project a problem belongs to: "My project: Summary is required". */
export function nameIssues(path: string, data: unknown, issues: FieldIssue[]): FieldIssue[] {
  if (describePath(path)?.kind !== "projects") return issues;
  const list = (data as { projects?: { title?: string }[] } | null)?.projects ?? [];
  return issues.map((issue) => {
    const index = /^projects\.(\d+)\./.exec(issue.field)?.[1];
    return index ? { ...issue, message: `${list[Number(index)]?.title || "Untitled project"}: ${issue.message}` } : issue;
  });
}
