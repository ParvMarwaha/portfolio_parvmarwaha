import "server-only";
import { GitHubStore } from "./github";
import { LocalStore } from "./local";
import type { ContentStore } from "./types";

/** The store the admin reads from and publishes to. */
export function getAdminStore(): ContentStore {
  const { GITHUB_TOKEN, GITHUB_OWNER, GITHUB_REPO, GITHUB_BRANCH, VERCEL } = process.env;
  if (GITHUB_TOKEN) {
    if (!GITHUB_OWNER || !GITHUB_REPO) throw new Error("Set GITHUB_OWNER and GITHUB_REPO");
    return new GitHubStore({
      token: GITHUB_TOKEN,
      owner: GITHUB_OWNER,
      repo: GITHUB_REPO,
      branch: GITHUB_BRANCH || "main",
    });
  }
  if (VERCEL) throw new Error("GITHUB_TOKEN is missing. Vercel cannot save files to its own disk.");
  return new LocalStore();
}
