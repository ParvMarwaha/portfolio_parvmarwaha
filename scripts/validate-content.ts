/** Runs before every build: a damaged content file stops the deployment, so the live site keeps the last good one. */
import { buildContent } from "../src/lib/content/build";
import { LocalStore } from "../src/lib/store/local";

async function main() {
  const { files } = await new LocalStore().snapshot();
  const { issues } = buildContent(files);
  for (const issue of issues) console.error(`✖ ${issue.path}: ${issue.message}`);
  console.log(issues.length ? `${issues.length} problem(s) found` : `✔ ${files.length} content files are valid`);
  if (issues.length) process.exitCode = 1;
}
void main();
