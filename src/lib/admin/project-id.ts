import "server-only";
import path from "node:path";

export const projectId = () => process.env.GITHUB_REPO || path.basename(/* turbopackIgnore: true */ process.cwd());
