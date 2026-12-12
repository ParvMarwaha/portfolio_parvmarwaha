import { describePath } from "@/lib/content/paths";
import { UPLOAD_PATTERN } from "@/lib/content/schema";
import {
  ConflictError,
  MissingUploadError,
  type CommitInput,
  type ContentStore,
  type DeployState,
  type PreviousFile,
  type PublishRecord,
  type Snapshot,
} from "./types";

export type GitHubConfig = { token: string; owner: string; repo: string; branch: string };

type TreeEntry = { path: string; type: string; sha: string };
type Head = { commit: string; tree: string; entries: TreeEntry[] };

export class GitHubError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Blobs never change for a given SHA, so they are safe to keep in memory. */
const blobCache = new Map<string, string>();

export class GitHubStore implements ContentStore {
  readonly mode = "github";

  constructor(
    private readonly config: GitHubConfig,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  private async api<T>(endpoint: string, init?: { method: string; body: unknown }): Promise<T> {
    const { owner, repo, token } = this.config;
    const response = await this.fetchImpl(`https://api.github.com/repos/${owner}/${repo}${endpoint}`, {
      method: init?.method ?? "GET",
      body: init ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "repo-cms",
      },
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new GitHubError(response.status, `GitHub ${response.status} on ${endpoint}: ${detail.slice(0, 300)}`);
    }
    return (await response.json()) as T;
  }

  private async head(): Promise<Head> {
    const ref = await this.api<{ object: { sha: string } }>(`/git/ref/heads/${this.config.branch}`);
    const commit = await this.api<{ tree: { sha: string } }>(`/git/commits/${ref.object.sha}`);
    const tree = await this.api<{ tree: TreeEntry[]; truncated: boolean }>(
      `/git/trees/${commit.tree.sha}?recursive=1`,
    );
    // A partial listing would make conflict checks unreliable.
    if (tree.truncated) throw new Error("The repository is too large for the GitHub tree API");
    return { commit: ref.object.sha, tree: commit.tree.sha, entries: tree.tree };
  }

  private async blob(sha: string): Promise<string> {
    let text = blobCache.get(sha);
    if (text === undefined) {
      const blob = await this.api<{ content: string }>(`/git/blobs/${sha}`);
      text = Buffer.from(blob.content, "base64").toString("utf8");
      blobCache.set(sha, text);
    }
    return text;
  }

  async snapshot(): Promise<Snapshot> {
    const { entries } = await this.head();
    const files = await Promise.all(
      entries
        .filter((e) => e.type === "blob" && describePath(e.path))
        .map(async (e) => ({ path: e.path, version: e.sha, text: await this.blob(e.sha) })),
    );
    return { files };
  }

  async stageUpload(data: Buffer): Promise<string> {
    // An unreferenced blob: no commit, so no deployment yet.
    const blob = await this.api<{ sha: string }>("/git/blobs", {
      method: "POST",
      body: { content: data.toString("base64"), encoding: "base64" },
    });
    return blob.sha;
  }

  async commit({ changes, uploads, message }: CommitInput): Promise<{ id: string }> {
    for (let attempt = 1; ; attempt++) {
      const head = await this.head();
      const current = new Map(head.entries.map((e) => [e.path, e.sha]));
      const conflicts = changes
        .filter((c) => (current.get(c.path) ?? null) !== c.baseVersion)
        .map((c) => c.path);
      if (conflicts.length) throw new ConflictError(conflicts);

      const entries = [
        ...changes.map((c) => {
          if (!describePath(c.path)) throw new Error(`Refusing to write ${c.path}`);
          const base = { path: c.path, mode: "100644", type: "blob" };
          return c.content === null ? { ...base, sha: null } : { ...base, content: c.content };
        }),
        ...uploads.map((u) => ({ path: u.path, mode: "100644", type: "blob", sha: u.ref })),
      ];

      let tree: { sha: string };
      try {
        tree = await this.api("/git/trees", { method: "POST", body: { base_tree: head.tree, tree: entries } });
      } catch (error) {
        if (error instanceof GitHubError && error.status === 422 && uploads.length) throw new MissingUploadError();
        throw error;
      }
      const commit = await this.api<{ sha: string }>("/git/commits", {
        method: "POST",
        body: { message, tree: tree.sha, parents: [head.commit] },
      });
      try {
        await this.api(`/git/refs/heads/${this.config.branch}`, {
          method: "PATCH",
          body: { sha: commit.sha, force: false },
        });
        return { id: commit.sha };
      } catch (error) {
        // Someone else committed in between: re-check for conflicts and try again.
        if (error instanceof GitHubError && error.status === 422 && attempt < 3) continue;
        throw error;
      }
    }
  }

  // Committed to the repository. vercel.json skips the rebuild for commits that only touch auth/.
  readonly passwords = {
    read: async () => {
      try {
        const file = await this.api<{ sha: string; content: string }>(
          `/contents/auth/passwords.json?ref=${encodeURIComponent(this.config.branch)}`,
        );
        return { text: Buffer.from(file.content, "base64").toString("utf8"), version: file.sha };
      } catch (error) {
        if (error instanceof GitHubError && error.status === 404) return null;
        throw error;
      }
    },
    write: async (text: string, version: string | null) => {
      await this.api("/contents/auth/passwords.json", {
        method: "PUT",
        body: {
          message: "auth: a password was changed",
          content: Buffer.from(text).toString("base64"),
          branch: this.config.branch,
          ...(version ? { sha: version } : {}),
        },
      });
    },
  };

  async history(): Promise<PublishRecord[]> {
    // Only commits that touched content, including ones a developer made.
    const commits = await this.api<{ sha: string; commit: { message: string; author: { date: string } } }[]>(
      `/commits?sha=${encodeURIComponent(this.config.branch)}&path=content&per_page=20`,
    );
    return commits.map((c) => ({ id: c.sha, message: c.commit.message, date: c.commit.author.date }));
  }

  async before(id: string): Promise<PreviousFile[]> {
    if (!/^[a-f0-9]{40}$/.test(id)) throw new Error("Unknown publish");
    const commit = await this.api<{ parents: { sha: string }[]; files: { filename: string; status: string }[] }>(
      `/commits/${id}`,
    );
    const parent = commit.parents[0]?.sha;
    if (!parent) return [];
    return Promise.all(
      commit.files
        .filter((f) => describePath(f.filename))
        .map(async (f) => {
          if (f.status === "added") return { path: f.filename, content: null };
          const old = await this.api<{ content: string }>(`/contents/${f.filename}?ref=${parent}`);
          return { path: f.filename, content: Buffer.from(old.content, "base64").toString("utf8") };
        }),
    );
  }

  async images(): Promise<string[]> {
    const { entries } = await this.head();
    return entries
      .filter((e) => e.type === "blob" && e.path.startsWith("public/uploads/"))
      .map((e) => e.path.slice("public".length))
      .filter((src) => UPLOAD_PATTERN.test(src));
  }

  async deployStatus(id: string): Promise<DeployState> {
    if (!/^[a-f0-9]{40}$/.test(id)) return "unknown";
    try {
      // Vercel reports each deployment as a commit status.
      const status = await this.api<{ state: string; statuses: unknown[] }>(`/commits/${id}/status`);
      if (!status.statuses.length) return "pending";
      if (status.state === "success") return "success";
      if (status.state === "failure" || status.state === "error") return "failure";
      return "pending";
    } catch {
      return "unknown";
    }
  }
}
