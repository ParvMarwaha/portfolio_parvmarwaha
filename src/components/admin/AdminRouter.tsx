"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dashboard } from "./screens/Dashboard";
import { TextScreen } from "./screens/Documents";
import { EditScreen } from "./screens/Editor";
import { HistoryScreen } from "./screens/History";
import { ListScreen } from "./screens/List";
import { MediaScreen } from "./screens/Media";

export function AdminRouter() {
  const [section, slug] = usePathname().split("/").slice(2);
  if (!section) return <Dashboard />;
  if (section === "projects") return slug ? <EditScreen key={slug} slug={slug} /> : <ListScreen />;
  if (section === "text") return <TextScreen />;
  if (section === "history") return <HistoryScreen />;
  if (section === "media") return <MediaScreen />;
  return <p>Page not found. <Link href="/admin" className="underline">Back to the start</Link></p>;
}
