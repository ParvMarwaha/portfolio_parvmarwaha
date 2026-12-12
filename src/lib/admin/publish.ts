/** Server-side checks on everything the browser asks to publish. */
import { z } from "zod";
import { nameIssues, serializeFile, validateContent, type FieldIssue } from "@/lib/content/format";
import { describePath } from "@/lib/content/paths";
import type { CommitInput } from "@/lib/store/types";

export const UPLOAD_SRC = /^\/uploads\/[a-z0-9-]+-[a-f0-9]{8}\.webp$/;

const requestSchema = z.object({
  changes: z
    .array(z.object({ path: z.string().max(200), data: z.unknown(), baseVersion: z.string().max(64).nullable() }))
    .min(1)
    .max(200),
  uploads: z.array(z.object({ src: z.string().regex(UPLOAD_SRC), ref: z.string().regex(/^[a-f0-9]{40}$/) })).max(100),
});

export type PublishProblem = { path: string; issues: FieldIssue[] };

export function prepareCommit(body: unknown, authorName: string): { commit: CommitInput } | { problems: PublishProblem[] } {
  const request = requestSchema.safeParse(body);
  if (!request.success) return { problems: [{ path: "", issues: [{ field: "", message: "The publish request was not understood" }] }] };

  const problems: PublishProblem[] = [];
  const changes: CommitInput["changes"] = [];
  const seen = new Set<string>();

  for (const change of request.data.changes) {
    const info = describePath(change.path);
    const fail = (message: string) => problems.push({ path: change.path, issues: [{ field: "", message }] });
    if (!info || seen.has(change.path)) {
      fail("This file cannot be edited");
      continue;
    }
    seen.add(change.path);
    if (change.data === null) {
      // Both files are needed by the site; projects are removed inside the projects file.
      fail("This cannot be deleted");
      continue;
    }
    const result = validateContent(change.path, change.data);
    if (!result.ok) problems.push({ path: change.path, issues: nameIssues(change.path, change.data, result.issues) });
    // Serialise the validated data, so unknown fields never reach the repository.
    else changes.push({ path: change.path, content: serializeFile(change.path, result.data), baseVersion: change.baseVersion });
  }
  if (problems.length) return { problems };

  const list = changes.map((c) => `- ${c.content === null ? "delete " : ""}${c.path}`).join("\n");
  const count = changes.length === 1 ? "1 change" : `${changes.length} changes`;
  return {
    commit: {
      changes,
      uploads: request.data.uploads.map((u) => ({ path: `public${u.src}`, ref: u.ref })),
      message: `content: publish ${count} (${authorName})\n\n${list}`,
    },
  };
}
