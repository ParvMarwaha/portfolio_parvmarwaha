"use client";

import { usePathname } from "next/navigation";

/** Keeps the site's cursor, intro, top bar and smooth scroll off the /admin screens. */
export default function SiteChrome({ admin, children }: { admin: React.ReactNode; children: React.ReactNode }) {
  return usePathname().startsWith("/admin") ? admin : children;
}
