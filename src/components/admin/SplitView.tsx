"use client";

/** The form on the left, the website on the right, updating as you type and following what you edit. */
import { ArrowLeft } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { LivePreview } from "./LivePreview";
import { buttonClass } from "./ui";
import type { Look } from "./usePreviewSync";

export type PreviewPage = { label: string; url: string };

type Props = {
  title: string;
  status: React.ReactNode;
  /** The pages this content appears on. The first is shown to begin with. */
  pages: PreviewPage[];
  /** Which page a field belongs to, if working on it should switch page. */
  pageFor?: (field: string) => string | undefined;
  /** The slug of the item being edited, so its card can be found on a list page. */
  item?: string;
  onDone: () => void;
  children: React.ReactNode;
};

/** The words in a field: for a list or the article editor, the line the cursor is on. */
function wordsIn(target: EventTarget) {
  if (target instanceof HTMLTextAreaElement) {
    const start = target.value.lastIndexOf("\n", target.selectionStart - 1) + 1;
    return target.value.slice(start).split("\n")[0];
  }
  if (target instanceof HTMLElement && target.isContentEditable) {
    const node = window.getSelection()?.anchorNode;
    return (node instanceof Element ? node : node?.parentElement)?.closest("p, h2, h3, li")?.textContent ?? "";
  }
  return target instanceof HTMLInputElement && ["text", "number"].includes(target.type) ? target.value : "";
}

export function SplitView({ title, status, pages, pageFor, item, onDone, children }: Props) {
  const [page, setPage] = useState(pages[0].url);
  const site = useRef<HTMLDivElement>(null);
  const look = useRef<Look | null>(item ? { text: "", item } : null);

  const send = useCallback(() => {
    if (!look.current) return;
    site.current?.querySelector("iframe")?.contentWindow?.postMessage({ type: "cms:look", look: look.current }, window.location.origin);
  }, []);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    // A page that has just opened asks what to show.
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.data?.type !== "cms:ready" || !look.current) return;
      look.current = { ...look.current, flash: true };
      send();
    };
    window.addEventListener("message", onMessage);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("message", onMessage);
    };
  }, [send]);

  const follow = (event: React.SyntheticEvent, flash: boolean) => {
    const field = (event.target as HTMLElement).closest<HTMLElement>("[data-field]")?.dataset.field;
    if (!field) return;
    look.current = { text: wordsIn(event.target), item, flash };
    const wanted = pageFor?.(field);
    if (wanted) setPage(wanted);
    send();
  };

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-canvas">
      <div className="flex flex-wrap items-center gap-3 px-3 py-2">
        <button type="button" className={buttonClass} onClick={onDone}><ArrowLeft className="size-4" /> Done</button>
        <p className="min-w-0 truncate font-medium">{title}</p>
        {status}
        {pages.length > 1 && (
          <div className="ml-auto flex gap-1 rounded-full bg-white p-1" role="group" aria-label="Page to preview">
            {pages.map((p) => (
              <button key={p.url} type="button" aria-pressed={page === p.url} onClick={() => setPage(p.url)} className={`rounded-full px-3.5 py-1.5 text-sm ${page === p.url ? "bg-night text-white" : "text-black/60 hover:bg-canvas"}`}>{p.label}</button>
            ))}
          </div>
        )}
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(22rem,30rem)_minmax(0,1fr)] gap-3 px-3 pb-3">
        <div className="space-y-3 overflow-y-auto pb-28" onFocus={(e) => follow(e, true)} onInput={(e) => follow(e, false)} onKeyUp={(e) => follow(e, false)}>
          {children}
        </div>
        {/* Ends above the publish bar, so it never hides what is being edited. A new page is a new frame:
            a frame's address stays fixed, so typing never reloads it. */}
        <div ref={site} className="min-h-0 pb-16"><LivePreview key={page} url={page} /></div>
      </div>
    </div>
  );
}
