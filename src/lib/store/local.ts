import { mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { describePath } from "@/lib/content/paths";
import { UPLOAD_PATTERN } from "@/lib/content/schema";
import { gitBlobSha } from "./blob";
import {
  ConflictError,
  MissingUploadError,
  type CommitInput,
  type ContentStore,
  type PreviousFile,
  type PublishRecord,
  type Snapshot,
} from "./types";

const UPLOAD_FILE = /^public\/uploads\/[^/]+$/;

export class LocalStore implements ContentStore {
  readonly mode = "local";

  constructor(private readonly root: string = /* turbopackIgnore: true */ process.cwd()) {}

  private resolve(file: string) {
    return path.join(/* turbopackIgnore: true */ this.root, file);
  }

  private async readText(file: string): Promise<string | null> {
    try {
      return await readFile(this.resolve(file), "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  }

  async snapshot(): Promise<Snapshot> {
    let names: string[] = [];
    try {
      names = await readdir(this.resolve("content"), { recursive: true });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
    const paths = names.map((n) => `content/${n.split(path.sep).join("/")}`).filter((p) => describePath(p));
    const files = await Promise.all(
      paths.sort().map(async (p) => {
        const text = (await this.readText(p)) ?? "";
        return { path: p, text, version: gitBlobSha(text) };
      }),
    );
    return { files };
  }

  async stageUpload(data: Buffer): Promise<string> {
    const ref = gitBlobSha(data);
    await mkdir(this.resolve(".staging"), { recursive: true });
    await writeFile(this.resolve(`.staging/${ref}`), data);
    return ref;
  }

  async commit({ changes, uploads, message }: CommitInput): Promise<{ id: string }> {
    // Check everything before writing anything, so a publish is all or nothing.
    const conflicts: string[] = [];
    const previous: PreviousFile[] = [];
    for (const change of changes) {
      if (!describePath(change.path)) throw new Error(`Refusing to write ${change.path}`);
      const current = await this.readText(change.path);
      const version = current === null ? null : gitBlobSha(current);
      if (version !== change.baseVersion) conflicts.push(change.path);
      previous.push({ path: change.path, content: current });
    }
    if (conflicts.length) throw new ConflictError(conflicts);

    const images = await Promise.all(
      uploads.map(async (upload) => {
        const valid = UPLOAD_FILE.test(upload.path) && UPLOAD_PATTERN.test(upload.path.slice("public".length));
        if (!valid || !/^[a-f0-9]{40}$/.test(upload.ref)) throw new Error(`Refusing to write ${upload.path}`);
        try {
          return { path: upload.path, data: await readFile(this.resolve(`.staging/${upload.ref}`)) };
        } catch {
          throw new MissingUploadError();
        }
      }),
    );

    for (const image of images) {
      await mkdir(path.dirname(this.resolve(image.path)), { recursive: true });
      await writeFile(this.resolve(image.path), image.data);
    }
    for (const change of changes) {
      if (change.content === null) {
        await rm(this.resolve(change.path), { force: true });
      } else {
        await mkdir(path.dirname(this.resolve(change.path)), { recursive: true });
        await writeFile(this.resolve(change.path), change.content, "utf8");
      }
    }
    await rm(this.resolve(".staging"), { recursive: true, force: true });
    // There is no Git here to remember earlier versions, so keep our own notes.
    const now = new Date();
    await mkdir(this.resolve(".history"), { recursive: true });
    await writeFile(
      this.resolve(`.history/${now.getTime()}.json`),
      JSON.stringify({ message, date: now.toISOString(), before: previous }),
    );
    return { id: "local" };
  }

  // Kept out of Git: it is encrypted with this computer's secret and is useless elsewhere.
  readonly passwords = {
    read: async () => {
      const text = await this.readText(".auth/passwords.json");
      return text === null ? null : { text, version: gitBlobSha(text) };
    },
    write: async (text: string, version: string | null) => {
      const current = await this.passwords.read();
      if ((current?.version ?? null) !== version) throw new ConflictError([".auth/passwords.json"]);
      await mkdir(this.resolve(".auth"), { recursive: true });
      await writeFile(this.resolve(".auth/passwords.json"), text, "utf8");
    },
  };

  private async record(id: string): Promise<{ message: string; date: string; before: PreviousFile[] }> {
    if (!/^\d+$/.test(id)) throw new Error("Unknown publish");
    return JSON.parse(await readFile(this.resolve(`.history/${id}.json`), "utf8"));
  }

  private async list(folder: string): Promise<string[]> {
    try {
      return await readdir(this.resolve(folder));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
      throw error;
    }
  }

  async history(): Promise<PublishRecord[]> {
    const ids = (await this.list(".history")).map((n) => n.replace(/\.json$/, "")).filter((id) => /^\d+$/.test(id));
    return Promise.all(
      ids.sort((a, b) => Number(b) - Number(a)).slice(0, 20).map(async (id) => {
        const { message, date } = await this.record(id);
        return { id, message, date };
      }),
    );
  }

  async before(id: string) {
    return (await this.record(id)).before.filter((f) => describePath(f.path));
  }

  async images(): Promise<string[]> {
    const names = (await this.list("public/uploads")).filter((n) => UPLOAD_PATTERN.test(`/uploads/${n}`));
    const dated = await Promise.all(
      names.map(async (name) => ({ name, time: (await stat(this.resolve(`public/uploads/${name}`))).mtimeMs })),
    );
    return dated.sort((a, b) => b.time - a.time).map((f) => `/uploads/${f.name}`);
  }

  async deployStatus() {
    return "live" as const;
  }
}
