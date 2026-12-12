"use client";

import { History, Undo2 } from "lucide-react";
import { useState } from "react";
import { useAdmin } from "../AdminProvider";
import { EmptyState, PageHeader, useConfirm } from "../kit";
import { buttonClass } from "../ui";
import { useHistory, usePublishSummary, when, type Publish } from "../useHistory";

export function HistoryScreen() {
  const { restore, changes } = useAdmin();
  const { records, failed } = useHistory();
  const summarise = usePublishSummary();
  const confirm = useConfirm();
  const [message, setMessage] = useState("");

  async function undo(record: Publish) {
    const ok = await confirm({
      title: "Undo this publish?",
      body: `These items go back to how they were before it, including any later edits to them.${changes.length ? " Unpublished edits to the same items are replaced." : ""} Nothing changes on the website until you publish.`,
      action: "Load earlier version",
    });
    if (!ok) return;
    const response = await fetch(`/api/admin/history?id=${record.id}`, { cache: "no-store" });
    if (!response.ok) return setMessage("Could not load that version.");
    const { files } = await response.json();
    try {
      restore(files);
      setMessage("The earlier version is loaded but not live yet. Check it, then press Publish.");
    } catch {
      setMessage("That version is damaged and needs your web team.");
    }
  }

  return (
    <>
      <PageHeader title="History" hint="Your last 20 publishes. Made a mistake? Undo it here." />
      {(message || failed) && <p role="status" className="mb-3 rounded-2xl bg-lime-pop px-5 py-3 text-sm">{message || "Could not load the history. Please try again."}</p>}
      {!records && !failed && <p className="text-sm text-black/55">Loading…</p>}
      {records && !records.length && (
        <EmptyState icon={<History className="size-5" />} title="Nothing published yet">Every time you press Publish, it is listed here.</EmptyState>
      )}
      <ol className="space-y-2">
        {records?.map((record) => {
          const { author, lines } = summarise(record.message);
          return (
            <li key={record.id} className="flex flex-wrap items-center gap-4 rounded-3xl bg-white p-5">
              <div className="min-w-0 flex-1">
                <p className="text-xs text-black/45">{when(record.date)}{author && ` · ${author}`}</p>
                <ul className="mt-1 text-sm font-medium">
                  {lines.map((line) => <li key={line} className="truncate">{line}</li>)}
                </ul>
              </div>
              <button type="button" className={buttonClass} onClick={() => void undo(record)}><Undo2 className="size-4" /> Undo this</button>
            </li>
          );
        })}
      </ol>
    </>
  );
}
