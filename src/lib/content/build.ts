/**
 * Checks the content files and lists what is wrong with them. The site itself imports the files directly
 * (src/content), so a damaged one is caught before the build and the live site keeps the last good version.
 */
import { parseFile, validateContent } from "./format";
import { contentPath } from "./paths";

export type ContentIssue = { path: string; message: string };

export function buildContent(files: { path: string; text: string }[]): { issues: ContentIssue[] } {
  const issues: ContentIssue[] = [];
  for (const path of Object.values(contentPath)) {
    const file = files.find((f) => f.path === path);
    if (!file) {
      issues.push({ path, message: "file is missing" });
      continue;
    }
    try {
      const result = validateContent(path, parseFile(path, file.text));
      if (!result.ok) issues.push(...result.issues.map((i) => ({ path, message: i.field ? `"${i.field}": ${i.message}` : i.message })));
    } catch (error) {
      issues.push({ path, message: (error as Error).message.split("\n")[0] });
    }
  }
  return { issues };
}
