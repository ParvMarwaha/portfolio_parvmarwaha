"use client";

import { Image as ImageIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAdmin } from "../AdminProvider";
import { contentPath } from "@/lib/content/paths";
import { imagesIn, projectsIn } from "../content";
import { EmptyState, PageHeader, Pill } from "../kit";

export function MediaScreen() {
  const { get, preview, uploaded, publishState } = useAdmin();
  const [published, setPublished] = useState<string[] | null>(null);
  const [failed, setFailed] = useState(false);
  const done = publishState.kind === "done";

  useEffect(() => {
    fetch("/api/admin/images", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((json) => setPublished(json.images))
      .catch(() => setFailed(true));
  }, [done]);

  const items = projectsIn(get(contentPath.projects)).map((p) => ({ href: `/admin/projects/${p.slug}`, name: String(p.title), images: new Set(imagesIn(p)) }));
  const waiting = new Set(uploaded());
  const images = published ? [...new Set([...waiting, ...published])] : [];

  return (
    <>
      <PageHeader title="Images" hint="Pictures you have uploaded here. To add one, upload it in the project where you want to use it." />
      {failed && <p role="alert" className="text-sm text-red-700">Could not load your images.</p>}
      {!published && !failed && <p className="text-sm text-black/55">Loading…</p>}
      {published && !images.length && <EmptyState icon={<ImageIcon className="size-5" />} title="No images yet" />}
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        {images.map((src) => {
          const users = items.filter((item) => item.images.has(src));
          return (
            <li key={src} className="rounded-3xl bg-white p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview(src)} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-2xl bg-canvas object-cover" />
              <p className="mt-2 truncate px-2 text-xs text-black/50">{src.replace("/uploads/", "")}</p>
              <div className="flex flex-wrap items-center gap-1 px-2 py-2 text-xs">
                {waiting.has(src) && <Pill tone="edited">Not published</Pill>}
                {users.length ? (
                  <Link href={users[0].href} className="min-w-0 truncate hover:underline">
                    {users[0].name}{users.length > 1 && ` +${users.length - 1}`}
                  </Link>
                ) : (
                  <Pill tone="hidden">Not used</Pill>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
