"use client";

/**
 * Holds the published content, the unpublished drafts and the publish process.
 * Drafts are saved in this browser until "Publish" turns them into one commit.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { draftChannel } from "@/lib/admin/draft-channel";
import { draftKey } from "@/lib/admin/draft-key";
import { idbSet } from "@/lib/admin/idb";
import { loadSaved, type Saved } from "@/lib/admin/saved";
import { sendImage, uploadImage } from "@/lib/admin/upload-client";
import { buildContent, type ContentIssue } from "@/lib/content/build";
import { nameIssues, parseFile, serializeFile, validateContent } from "@/lib/content/format";
import { describePath, type ContentKind } from "@/lib/content/paths";
import type { PublishProblem } from "@/lib/admin/publish";

export type Data = Record<string, unknown>;
type RemoteFile = { version: string; data: Data | null; text: string };

export type PublishState =
  | { kind: "idle" }
  | { kind: "publishing" }
  | { kind: "deploying"; message: string }
  | { kind: "done"; message: string }
  | { kind: "error"; message: string; problems?: PublishProblem[]; conflicts?: string[] };

type Admin = {
  get: (path: string) => Data | null;
  /** What is on the website now, without this browser's drafts. */
  published: (path: string) => Data | null;
  list: (kind: ContentKind) => { path: string; data: Data | null }[];
  update: (path: string, data: Data) => void;
  remove: (path: string) => void;
  discard: (paths?: string[]) => void;
  changes: { path: string; kind: "new" | "edited" | "deleted"; stale: boolean }[];
  issues: ContentIssue[];
  upload: (file: File) => Promise<string>;
  preview: (src: string) => string;
  /** Images uploaded in this browser that are not published yet. */
  uploaded: () => string[];
  /** Loads an earlier version back as drafts, to be published again. */
  restore: (files: { path: string; content: string | null }[]) => void;
  publish: () => Promise<void>;
  publishState: PublishState;
  /** Files whose problems should stay marked on their forms. */
  flagged: string[];
  /** Mark a file's problems now, without waiting for Publish. */
  flag: (path: string) => void;
  /** Changes whenever content is replaced from outside the forms. */
  revision: number;
  mode: "local" | "github";
  userName: string;
};

const AdminContext = createContext<Admin | null>(null);
export const useAdmin = () => useContext(AdminContext)!;

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

async function fetchRemote() {
  const response = await fetch("/api/admin/content", { cache: "no-store" });
  if (response.status === 401) {
    window.location.assign("/admin/login");
    throw new Error("Please log in again.");
  }
  const json = await response.json();
  if (!response.ok) throw new Error(json.error ?? "Could not load your content.");
  const files: Record<string, RemoteFile> = {};
  for (const file of json.files as { path: string; text: string; version: string }[]) {
    let data: Data | null = null;
    try {
      data = parseFile(file.path, file.text) as Data;
    } catch (error) {
      console.error(error);
    }
    files[file.path] = { version: file.version, data, text: file.text };
  }
  return { mode: json.mode as Admin["mode"], files };
}

export function AdminProvider({ email, userName, project, children }: { email: string; userName: string; project: string; children: React.ReactNode }) {
  const [remote, setRemote] = useState<Record<string, RemoteFile> | null>(null);
  const [mode, setMode] = useState<Admin["mode"]>("local");
  const [saved, setSaved] = useState<Saved>({ drafts: {}, uploads: {} });
  const [loadError, setLoadError] = useState("");
  const [publishState, setPublishState] = useState<PublishState>({ kind: "idle" });
  const [revision, setRevision] = useState(0);
  const [flagged, setFlagged] = useState<string[]>([]);
  const savedRef = useRef(saved);
  const polling = useRef(0);
  const storageKey = draftKey(project, email);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchRemote(), loadSaved(project, email).catch(() => undefined)])
      .then(([content, stored]) => {
        if (cancelled) return;
        if (stored) {
          savedRef.current = stored;
          setSaved(stored);
        }
        setMode(content.mode);
        setRemote(content.files);
      })
      .catch((error: Error) => !cancelled && setLoadError(error.message));
    return () => {
      cancelled = true;
    };
  }, [project, email]);

  const commitSaved = useCallback(
    // `published`: the files on the website have changed too, so a preview must fetch them again.
    (next: (current: Saved) => Saved, published = false) => {
      savedRef.current = next(savedRef.current);
      setSaved(savedRef.current);
      idbSet(storageKey, savedRef.current)
        // The live preview listens for this.
        .then(() => {
          window.dispatchEvent(new Event("cms:saved"));
          const channel = draftChannel(project);
          channel.postMessage({ published });
          channel.close();
        })
        .catch((error) => console.error("Could not save draft", error));
    },
    [storageKey, project],
  );

  const get = useCallback(
    (path: string): Data | null => {
      const draft = saved.drafts[path];
      return draft ? draft.data : (remote?.[path]?.data ?? null);
    },
    [remote, saved.drafts],
  );

  const published = useCallback((path: string) => remote?.[path]?.data ?? null, [remote]);

  const setDraft = useCallback(
    (path: string, data: Data | null) => {
      commitSaved((current) => {
        const file = remote?.[path];
        const drafts = { ...current.drafts };
        const baseVersion = drafts[path] ? drafts[path].baseVersion : (file?.version ?? null);
        // Undoing an edit removes it from the unpublished list.
        const unchanged = data === null ? !file && baseVersion === null : !!file && baseVersion === file.version && same(data, file.data);
        if (unchanged) delete drafts[path];
        else drafts[path] = { data, baseVersion };
        return { ...current, drafts };
      });
      setPublishState((state) => (state.kind === "error" || state.kind === "done" ? { kind: "idle" } : state));
    },
    [commitSaved, remote],
  );

  const discard = useCallback(
    (paths?: string[]) => {
      commitSaved((current) => {
        const drafts = paths ? { ...current.drafts } : {};
        for (const path of paths ?? []) delete drafts[path];
        return { ...current, drafts };
      });
      setRevision((r) => r + 1);
      setPublishState({ kind: "idle" });
    },
    [commitSaved],
  );

  const list = useCallback(
    (kind: ContentKind) =>
      [...new Set([...Object.keys(remote ?? {}), ...Object.keys(saved.drafts)])]
        .filter((path) => describePath(path)?.kind === kind && saved.drafts[path]?.data !== null)
        .sort()
        .map((path) => ({ path, data: get(path) })),
    [remote, saved.drafts, get],
  );

  const changes = useMemo<Admin["changes"]>(
    () =>
      Object.entries(saved.drafts).map(([path, draft]) => ({
        path,
        kind: draft.data === null ? "deleted" : draft.baseVersion === null ? "new" : "edited",
        stale: draft.baseVersion !== (remote?.[path]?.version ?? null),
      })),
    [saved.drafts, remote],
  );

  const issues = useMemo(
    () => buildContent(Object.entries(remote ?? {}).map(([path, file]) => ({ path, text: file.text }))).issues,
    [remote],
  );

  const upload = useCallback(
    async (file: File) => {
      const result = await uploadImage(file);
      commitSaved((current) => ({
        ...current,
        uploads: { ...current.uploads, [result.src]: { ref: result.ref, dataUrl: result.dataUrl } },
      }));
      return result.src;
    },
    [commitSaved],
  );

  const preview = useCallback((src: string) => savedRef.current.uploads[src]?.dataUrl ?? src, []);

  const restore = useCallback(
    (files: { path: string; content: string | null }[]) => {
      for (const file of files) {
        // Undoing the commit that first added a file must not delete it: the site cannot build without it.
        if (file.content !== null) setDraft(file.path, parseFile(file.path, file.content) as Data);
      }
      setRevision((r) => r + 1);
    },
    [setDraft],
  );

  const uploaded = useCallback(
    () => Object.entries(savedRef.current.uploads).filter(([, u]) => !u.published).map(([src]) => src),
    [],
  );

  const watchDeployment = useCallback(async (id: string) => {
    const run = ++polling.current;
    setPublishState({ kind: "deploying", message: "Publishing… your changes will be live in about 1–2 minutes." });
    for (let i = 0; i < 40; i++) {
      await new Promise((resolve) => setTimeout(resolve, 6000));
      if (polling.current !== run) return;
      const response = await fetch(`/api/admin/status?id=${id}`, { cache: "no-store" }).catch(() => null);
      const state = response?.ok ? (await response.json()).state : "unknown";
      if (state === "success") return setPublishState({ kind: "done", message: "Your changes are live." });
      if (state === "failure") {
        return setPublishState({ kind: "error", message: "Your changes were saved, but the website could not be rebuilt. Please contact your developer." });
      }
      if (state === "unknown") break;
    }
    setPublishState({ kind: "done", message: "Published. Changes are usually live within 2 minutes; refresh the website to check." });
  }, []);

  const publish = useCallback(async () => {
    const { drafts, uploads } = savedRef.current;
    const entries = Object.entries(drafts);
    if (!entries.length) return;

    const problems: PublishProblem[] = [];
    for (const [path, draft] of entries) {
      if (draft.data === null) continue;
      const result = validateContent(path, draft.data);
      if (!result.ok) problems.push({ path, issues: nameIssues(path, draft.data, result.issues) });
    }
    setFlagged(problems.map((p) => p.path));
    if (problems.length) return setPublishState({ kind: "error", message: "Some content needs fixing before it can be published.", problems });

    polling.current++;
    setPublishState({ kind: "publishing" });
    try {
      const referenced = JSON.stringify(entries.map(([, draft]) => draft.data));
      const needed = Object.entries(uploads).filter(([src, u]) => !u.published && referenced.includes(src));
      const send = (refs: { src: string; ref: string }[]) =>
        fetch("/api/admin/publish", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            changes: entries.map(([path, draft]) => ({ path, data: draft.data, baseVersion: draft.baseVersion })),
            uploads: refs,
          }),
        });

      let response = await send(needed.map(([src, u]) => ({ src, ref: u.ref })));
      if (response.status === 422) {
        // The server no longer holds a staged image: send it again and retry once.
        const refs = [];
        for (const [src, u] of needed) {
          const blob = await (await fetch(u.dataUrl)).blob();
          refs.push({ src, ref: (await sendImage(blob, "image.webp")).ref });
        }
        response = await send(refs);
      }

      const json = await response.json().catch(() => ({}));
      if (response.status === 401) {
        return setPublishState({ kind: "error", message: "Your session has ended. Log in again; your drafts are saved in this browser." });
      }
      if (!response.ok) {
        if (json.conflicts) setRemote((await fetchRemote()).files);
        return setPublishState({ kind: "error", message: json.error ?? "Publishing failed. Please try again.", problems: json.problems, conflicts: json.conflicts });
      }

      // Treat what was just sent as published, keeping anything typed meanwhile.
      const content = await fetchRemote().catch(() => null);
      const sent = Object.fromEntries(entries);
      commitSaved((current) => {
        const nextDrafts = { ...current.drafts };
        for (const [path, draft] of Object.entries(nextDrafts)) {
          if (sent[path] === draft) delete nextDrafts[path];
          else if (sent[path]) nextDrafts[path] = { ...draft, baseVersion: content?.files[path]?.version ?? null };
        }
        const nextUploads = { ...current.uploads };
        for (const [src] of needed) nextUploads[src] = { ...nextUploads[src], published: true };
        return { drafts: nextDrafts, uploads: nextUploads };
      }, true);
      if (content) setRemote(content.files);
      else {
        setRemote((files) => {
          const next = { ...files };
          for (const [path, draft] of entries) {
            if (draft.data === null) delete next[path];
            else next[path] = { version: "", data: draft.data, text: serializeFile(path, draft.data) };
          }
          return next;
        });
      }
      if (json.id === "local") setPublishState({ kind: "done", message: "Saved to the files on this computer (local mode)." });
      else void watchDeployment(json.id);
    } catch (error) {
      setPublishState({ kind: "error", message: error instanceof Error ? error.message : "Publishing failed." });
    }
  }, [commitSaved, watchDeployment]);

  if (loadError) return <p role="alert" className="m-6 rounded-3xl bg-red-50 p-6 text-red-800">{loadError}</p>;
  if (!remote) return <p className="p-10 text-center text-black/55">Loading your website…</p>;

  const value: Admin = {
    get,
    published,
    list,
    update: setDraft,
    remove: (path) => setDraft(path, null),
    discard,
    changes,
    issues,
    upload,
    preview,
    uploaded,
    restore,
    publish,
    publishState,
    flagged,
    flag: (path) => setFlagged((list) => (list.includes(path) ? list : [...list, path])),
    revision,
    mode,
    userName,
  };
  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}
