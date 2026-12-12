"use client";

import { useEffect, useState } from "react";
import { useAdmin } from "./AdminProvider";
import { nameOf } from "./content";

export type Publish = { id: string; message: string; date: string };

export function useHistory() {
  const { publishState } = useAdmin();
  const [records, setRecords] = useState<Publish[] | null>(null);
  const [failed, setFailed] = useState(false);
  // Reload once a publish finishes, so it appears in the list.
  const published = publishState.kind === "done";
  useEffect(() => {
    fetch("/api/admin/history", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((json) => setRecords(json.records))
      .catch(() => setFailed(true));
  }, [published]);
  return { records, failed };
}

/** Turns a commit message into plain sentences. */
export function usePublishSummary() {
  const { get } = useAdmin();
  return (message: string) => {
    const [first, ...rest] = message.split("\n");
    const lines = rest
      .filter((line) => line.startsWith("- "))
      .map((line) => {
        const deleted = line.startsWith("- delete ");
        const path = line.slice(deleted ? 9 : 2);
        return `${deleted ? "Deleted " : ""}${nameOf(path, get(path))}`;
      });
    const author = /\(([^)]+)\)$/.exec(first)?.[1];
    return { author, lines: lines.length ? lines : [first] };
  };
}

export function when(date: string) {
  return new Date(date).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}
