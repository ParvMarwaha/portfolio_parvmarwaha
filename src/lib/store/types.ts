/**
 * The only way content is read or written. To move to a database later,
 * implement this interface and return it from `./index.ts` and `./public.ts`.
 */
export type ContentFile = {
  path: string;
  text: string;
  /** Opaque token that changes whenever the file changes (a git blob SHA today). */
  version: string;
};

export type Snapshot = { files: ContentFile[] };

export type FileChange = {
  path: string;
  /** New file text, or null to delete. */
  content: string | null;
  /** Version the edit was based on, or null if the file is new. */
  baseVersion: string | null;
};

export type StagedUpload = { path: string; ref: string };

export type CommitInput = {
  changes: FileChange[];
  uploads: StagedUpload[];
  message: string;
};

export type DeployState = "pending" | "success" | "failure" | "live" | "unknown";

export type PublishRecord = { id: string; message: string; date: string };
/** A file as it was before a publish. `content` is null if that publish created it. */
export type PreviousFile = { path: string; content: string | null };

export interface ContentSource {
  snapshot(): Promise<Snapshot>;
}

export interface ContentStore extends ContentSource {
  readonly mode: "local" | "github";
  /** Holds an image until the next publish and returns a reference to it. */
  stageUpload(data: Buffer): Promise<string>;
  commit(input: CommitInput): Promise<{ id: string }>;
  deployStatus(id: string): Promise<DeployState>;
  /** Recent publishes, newest first. */
  history(): Promise<PublishRecord[]>;
  before(id: string): Promise<PreviousFile[]>;
  /** Public addresses of every uploaded image. */
  images(): Promise<string[]>;
  /** The encrypted password file. It is not content: the admin never serves or edits it. */
  readonly passwords: {
    read(): Promise<{ text: string; version: string } | null>;
    write(text: string, version: string | null): Promise<void>;
  };
}

export class ConflictError extends Error {
  constructor(public readonly paths: string[]) {
    super("Some files changed since you started editing");
  }
}

export class MissingUploadError extends Error {
  constructor() {
    super("An uploaded image is no longer available");
  }
}
