"use client";

import { ExternalLink, Eye, History, Home, Image as ImageIcon, Images, KeyRound, LogOut, Menu, Search, Type, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { logout } from "@/app/admin/actions";
import { useAdmin } from "./AdminProvider";
import { contentPath } from "@/lib/content/paths";
import { projectsIn } from "./content";
import { PublishDock } from "./PublishDock";
import { buttonClass } from "./ui";

const nav = [
  { heading: "", items: [["/admin", "Home", Home]] },
  { heading: "Content", items: [["/admin/projects", "Projects", Images], ["/admin/text", "Text & contact", Type], ["/admin/media", "Images", ImageIcon]] },
  { heading: "Website", items: [["/admin/history", "History", History]] },
] as const;

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { userName, get } = useAdmin();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  // A picture dropped beside its target must not make the browser open it and leave the editor.
  useEffect(() => {
    const ignore = (event: DragEvent) => event.dataTransfer?.types.includes("Files") && event.preventDefault();
    window.addEventListener("dragover", ignore);
    window.addEventListener("drop", ignore);
    return () => {
      window.removeEventListener("dragover", ignore);
      window.removeEventListener("drop", ignore);
    };
  }, []);
  const firm = String(get(contentPath.site)?.name || "Your website");

  const sidebar = (
    <div className="flex h-full flex-col gap-6 overflow-y-auto p-4">
      <Link href="/admin" className="flex items-center gap-3 px-2">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-night text-lg font-medium text-lime-pop">{firm[0]}</span>
        <span className="min-w-0">
          <span className="block truncate font-medium leading-tight">{firm}</span>
          <span className="text-xs text-black/50">Website manager</span>
        </span>
      </Link>
      <nav aria-label="Admin" className="flex-1 space-y-5">
        {nav.map((group) => (
          <div key={group.heading}>
            {group.heading && <p className="mb-1 px-3 text-[11px] font-medium uppercase tracking-widest text-black/40">{group.heading}</p>}
            {group.items.map(([href, label, Icon]) => {
              const active = href === "/admin" ? pathname === href : pathname.startsWith(href);
              return (
                <Link key={href} href={href} aria-current={active ? "page" : undefined} onClick={() => setOpenOn(null)} className={`flex items-center gap-3 rounded-full px-3 py-2.5 text-sm transition ${active ? "bg-night font-medium text-white" : "text-black/70 hover:bg-black/5"}`}>
                  <Icon className="size-[18px]" /> {label}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="flex items-center gap-3 rounded-2xl bg-canvas p-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-lime-pop font-medium">{userName[0]?.toUpperCase()}</span>
        <span className="min-w-0 flex-1 truncate text-sm font-medium">{userName}</span>
        <Link href="/admin/password" aria-label="Change password" title="Change password" className="flex size-9 items-center justify-center rounded-full hover:bg-black/5"><KeyRound className="size-4" /></Link>
        <form action={logout}>
          <button aria-label="Log out" title="Log out" className="flex size-9 items-center justify-center rounded-full hover:bg-black/5"><LogOut className="size-4" /></button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="lg:flex lg:gap-3 lg:p-3">
      <aside className="sticky top-3 hidden h-[calc(100vh-1.5rem)] w-60 shrink-0 rounded-3xl bg-white lg:block">{sidebar}</aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/40" onClick={() => setOpenOn(null)} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] rounded-r-3xl bg-white">
            <button type="button" aria-label="Close menu" className="absolute right-3 top-5" onClick={() => setOpenOn(null)}><X className="size-5" /></button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="min-w-0 flex-1 pb-36">
        <header className="flex items-center gap-2 px-3 py-3 lg:px-4 lg:py-2">
          <button type="button" aria-label="Open menu" className={`${buttonClass} !px-2.5 lg:hidden`} onClick={() => setOpenOn(pathname)}><Menu className="size-5" /></button>
          <SearchBox />
          <a href="/admin/preview" target="_blank" rel="noopener" aria-label="Preview changes" className={`${buttonClass} ml-auto`}>
            <Eye className="size-4" /> <span className="hidden sm:inline">Preview</span>
          </a>
          <a href="/" target="_blank" rel="noopener" aria-label="View live website" className={buttonClass}>
            <ExternalLink className="size-4" /> <span className="hidden sm:inline">View website</span>
          </a>
        </header>
        <main className="mx-auto max-w-6xl px-3 pt-4 lg:px-4">{children}</main>
      </div>
      <PublishDock />
    </div>
  );
}

/** Jump straight to any project or screen. */
function SearchBox() {
  const { get } = useAdmin();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        input.current?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const everything = useMemo(
    () => [
      ...projectsIn(get(contentPath.projects)).map((p) => ({ href: `/admin/projects/${p.slug}`, label: `Project: ${p.title}` })),
      { href: "/admin/text#home", label: "Home page: cover line, introduction" },
      { href: "/admin/text#contact", label: "Contact: email, phone, availability, social links" },
      { href: "/admin/text#about", label: "About page: text, what I do, toolkit" },
      { href: "/admin/text#search", label: "Search and sharing: title, description" },
      { href: "/admin/media", label: "Images" },
      { href: "/admin/history", label: "History: undo a publish" },
    ],
    [get],
  );
  const results = query.trim() ? everything.filter((r) => r.label.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 8) : [];
  const go = (href: string) => {
    setQuery("");
    input.current?.blur();
    router.push(href);
  };

  return (
    <div className="relative min-w-0 flex-1 sm:max-w-sm">
      <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-black/40" />
      <input
        ref={input}
        aria-label="Search your website"
        placeholder="Search…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && results[0]) go(results[0].href);
          if (e.key === "Escape") setQuery("");
        }}
        className="w-full rounded-full bg-white py-2.5 pl-11 pr-4 text-sm"
      />
      {query.trim() && (
        <ul className="absolute inset-x-0 top-full z-30 mt-2 min-w-64 overflow-hidden rounded-2xl bg-white py-2 shadow-xl">
          {results.map((r) => (
            <li key={r.href + r.label}>
              <button type="button" className="w-full truncate px-4 py-2 text-left text-sm hover:bg-canvas" onClick={() => go(r.href)}>{r.label}</button>
            </li>
          ))}
          {!results.length && <li className="px-4 py-2 text-sm text-black/50">Nothing found.</li>}
        </ul>
      )}
    </div>
  );
}
