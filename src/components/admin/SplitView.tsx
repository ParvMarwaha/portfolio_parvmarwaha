"use client";

/** The form on the left, the website on the right, updating as you type. */
import { ArrowLeft } from "lucide-react";
import { useEffect } from "react";
import { LivePreview } from "./LivePreview";
import { buttonClass } from "./ui";

export type PreviewPage = { label: string; url: string };

export function SplitView({ title, status, pages, page, onPage, onDone, children }: { title: string; status: React.ReactNode; pages: PreviewPage[]; page: string; onPage: (url: string) => void; onDone: () => void; children: React.ReactNode }) {
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);
  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-canvas">
      <div className="flex items-center gap-3 px-3 py-2">
        <button type="button" className={buttonClass} onClick={onDone}><ArrowLeft className="size-4" /> Done</button>
        <p className="min-w-0 truncate font-medium">{title}</p>
        {status}
        <div className="ml-auto flex gap-1 rounded-full bg-white p-1" role="group" aria-label="Page to preview">
          {pages.map((p) => (
            <button key={p.url} type="button" aria-pressed={page === p.url} onClick={() => onPage(p.url)} className={`rounded-full px-3.5 py-1.5 text-sm ${page === p.url ? "bg-night text-white" : "text-black/60 hover:bg-canvas"}`}>{p.label}</button>
          ))}
        </div>
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(22rem,30rem)_minmax(0,1fr)] gap-3 px-3 pb-3">
        <div className="space-y-3 overflow-y-auto pb-28">{children}</div>
        {/* Ends above the publish bar, so the bar never hides what is being edited. A new page is a new frame: the
            address of a frame stays fixed, so typing never reloads it. */}
        <div className="min-h-0 pb-16"><LivePreview key={page} url={page} /></div>
      </div>
    </div>
  );
}
