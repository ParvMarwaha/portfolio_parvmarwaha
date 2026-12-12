"use client";

import { useMemo } from "react";
import { validateContent } from "@/lib/content/format";
import { useAdmin, type Data } from "./AdminProvider";
import type { Errors } from "./Fields";

/** Problems are marked after a publish attempt, and clear as they are fixed. */
export function useErrors(path: string, data: Data | null): Errors {
  const attempted = useAdmin().flagged.includes(path);
  return useMemo(() => {
    if (!attempted || !data) return {};
    const result = validateContent(path, data);
    return result.ok ? {} : Object.fromEntries(result.issues.map((i) => [i.field, i.message]));
  }, [attempted, path, data]);
}
