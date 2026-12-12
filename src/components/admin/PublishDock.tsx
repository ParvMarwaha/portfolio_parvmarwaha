"use client";

/** The one place to publish. It appears whenever there is something to say. */
import { Check, Eye, Loader2, Undo2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useAdmin } from "./AdminProvider";
import { adminLink, nameOf } from "./content";
import { useConfirm } from "./kit";
import { accentClass } from "./ui";

const words = { new: "New", edited: "Edited", deleted: "Deleted" };

export function PublishDock() {
  const { changes, publish, discard, get, publishState: state } = useAdmin();
  const confirm = useConfirm();
  const [review, setReview] = useState(false);
  const busy = state.kind === "publishing" || state.kind === "deploying";
  const count = changes.length;
  if (state.kind === "idle" && !count) return null;

  const label = (path: string) => nameOf(path, get(path));
  const stale = changes.filter((c) => c.stale);
  const status =
    state.kind === "publishing" ? "Publishing…"
    : state.kind === "deploying" || (state.kind === "done" && !count) ? state.message
    : `${count} ${count === 1 ? "change" : "changes"} not live yet`;
  const quiet = "rounded-full px-3 py-2 text-sm text-white/80 hover:bg-white/10";

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 z-40 flex flex-col items-center gap-2 px-3 lg:pl-60">
      {state.kind === "error" && (
        <div role="alert" className="pointer-events-auto max-h-[40vh] w-full max-w-xl overflow-auto rounded-3xl border border-red-200 bg-red-50 p-5 text-sm shadow-xl">
          <p className="font-medium">{state.message}</p>
          {state.problems?.map((p) => (
            <p key={p.path} className="mt-2">
              <Link className="font-medium underline" href={adminLink(p.path)}>{label(p.path)}</Link>
              <span className="block text-black/65">{p.issues.map((i) => i.message).join(" · ")}</span>
            </p>
          ))}
          {state.conflicts && (
            <>
              <p className="mt-2">Someone else changed {state.conflicts.map(label).join(", ")}. Nothing was published or overwritten.</p>
              <p className="mt-1">Copy anything you want to keep, then load their version and make your edit again.</p>
              <button
                type="button"
                className="mt-3 rounded-full bg-night px-4 py-2 text-white"
                onClick={async () => (await confirm({ title: "Discard your edits to these items?", action: "Discard mine" })) && discard(state.conflicts)}
              >
                Discard my edits and load the latest
              </button>
            </>
          )}
        </div>
      )}
      {review && count > 0 && (
        <ul className="pointer-events-auto max-h-[40vh] w-full max-w-xl overflow-auto rounded-3xl bg-white p-3 shadow-xl">
          {changes.map((c) => (
            <li key={c.path} className="flex items-center gap-3 rounded-2xl px-3 py-2 text-sm hover:bg-canvas">
              <span className="w-14 shrink-0 text-xs text-black/50">{words[c.kind]}</span>
              {c.kind === "deleted" ? <span className="min-w-0 flex-1 truncate">{label(c.path)}</span> : <Link className="min-w-0 flex-1 truncate font-medium hover:underline" href={adminLink(c.path)} onClick={() => setReview(false)}>{label(c.path)}</Link>}
              <button type="button" className="flex items-center gap-1 text-red-700" onClick={async () => (await confirm({ title: "Undo this change?", body: label(c.path), action: "Undo" })) && discard([c.path])}>
                <Undo2 className="size-3.5" /> Undo
              </button>
            </li>
          ))}
        </ul>
      )}
      {state.kind !== "error" && stale.length > 0 && (
        <p className="pointer-events-auto rounded-full bg-amber-100 px-4 py-2 text-sm text-amber-900">Someone else has updated {stale.map((c) => label(c.path)).join(", ")}.</p>
      )}
      <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1 rounded-[2rem] bg-night py-2 pl-5 pr-2 text-white shadow-2xl">
        <p role="status" className="mr-2 flex items-center gap-2 py-2 text-sm">
          {busy ? <Loader2 className="size-4 animate-spin" /> : count ? <span className="size-2 rounded-full bg-amber-400" /> : <Check className="size-4 text-lime-pop" />}
          {status}
        </p>
        {count > 0 && (
          <>
            <button type="button" className={quiet} aria-expanded={review} onClick={() => setReview(!review)}>Review</button>
            <a className={`${quiet} inline-flex items-center gap-1.5`} href="/admin/preview" target="_blank" rel="noopener"><Eye className="size-4" /> Preview</a>
            <button type="button" className={quiet} disabled={busy} onClick={async () => (await confirm({ title: "Discard all changes?", body: "Everything not yet published will be lost.", action: "Discard all" })) && discard()}>Discard</button>
            <button type="button" className={accentClass} disabled={busy} onClick={() => { setReview(false); void publish(); }}>Publish</button>
          </>
        )}
      </div>
    </div>
  );
}
