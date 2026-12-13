"use client";

import { AlertTriangle, ArrowRight, Eye, EyeOff, Images, Phone, Type, User } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { contentPath } from "@/lib/content/paths";
import { useAdmin } from "../AdminProvider";
import { adminLink, nameOf, projectsIn } from "../content";
import { accentClass, buttonClass, cardClass } from "../ui";
import { useHistory, usePublishSummary, when } from "../useHistory";

const actions = [
  { label: "Add a project", note: "Show new work", href: "/admin/projects?new=1", icon: Images },
  { label: "Edit the home page", note: "Cover line, introduction", href: "/admin/text#home", icon: Type },
  { label: "Contact details", note: "Email, phone, availability", href: "/admin/text#contact", icon: Phone },
  { label: "About page", note: "Text, what I do, toolkit", href: "/admin/text#about", icon: User },
];

export function Dashboard() {
  const { get, changes, issues, userName, mode, preview, publish, publishState } = useAdmin();
  const { records } = useHistory();
  const passwordChanged = useSearchParams().get("password") === "changed";
  const summarise = usePublishSummary();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const projects = projectsIn(get(contentPath.projects));
  const count = changes.length;

  const todo = [
    ...issues.map((i) => ({ icon: AlertTriangle, tone: "bg-red-100", text: `${nameOf(i.path)}: ${i.message}`, href: adminLink(i.path) })),
    ...projects.filter((p) => p.hidden).map((p) => ({ icon: EyeOff, tone: "bg-amber-100", text: `${p.title} is hidden from the website`, href: `/admin/projects/${p.slug}` })),
  ];

  return (
    <>
      {passwordChanged && (
        <p role="status" className="mb-4 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          Your password has been changed. Other devices will be logged out within a minute.
        </p>
      )}
      <h1 className="text-4xl font-medium tracking-tight">{greeting}, {userName.split(" ")[0]}</h1>
      <p className="mt-1 text-sm text-black/55">
        {count ? "You have changes waiting to be published." : "Your website is up to date with everything you have written."}
        {mode === "local" && " Working on this computer: publishing saves to the project’s files, which still need a commit and push."}
      </p>

      <div className="mt-6 grid gap-3 xl:grid-cols-3">
        <div className="space-y-3 xl:col-span-2">
          <section className="hero-sky rounded-3xl p-6 sm:p-8">
            <span className="inline-block rounded-full bg-white px-3 py-1 text-xs font-medium">{count ? "Not live yet" : "All published"}</span>
            <h2 className="mt-4 text-2xl font-medium tracking-tight sm:text-3xl">{count ? "Ready when you are" : "What would you like to change?"}</h2>
            <p className="mt-1 max-w-md text-sm text-black/60">
              {count ? "Check how it looks, then publish. Visitors see nothing until you do." : "Edit anything, preview it, then publish. It goes live in a minute or two."}
            </p>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <a href="/admin/preview" target="_blank" rel="noopener" className={buttonClass}><Eye className="size-4" /> Preview website</a>
              {count ? (
                <button type="button" className={accentClass} disabled={publishState.kind === "publishing"} onClick={() => void publish()}>Publish now</button>
              ) : (
                <Link href="/admin/projects?new=1" className={accentClass}>New project</Link>
              )}
            </div>
          </section>

          <section className={cardClass}>
            <h2 className="text-lg font-medium">Quick actions</h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {actions.map(({ label, note, href, icon: Icon }) => (
                <Link key={label} href={href} className="group flex items-center gap-3 rounded-2xl bg-canvas/70 p-3 transition hover:bg-lime-pop">
                  <span className="flex size-10 items-center justify-center rounded-full bg-white"><Icon className="size-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{label}</span>
                    <span className="text-xs text-black/55">{note}</span>
                  </span>
                  <ArrowRight className="size-4 opacity-40 group-hover:opacity-100" />
                </Link>
              ))}
            </div>
          </section>

          <section className={cardClass}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium">First on your website</h2>
              <Link href="/admin/projects" className="text-sm hover:underline">All projects →</Link>
            </div>
            <ul className="mt-3 space-y-1">
              {projects.slice(0, 4).map((p) => (
                <li key={String(p.slug)}>
                  <Link href={`/admin/projects/${p.slug}`} className="flex items-center gap-3 rounded-2xl p-2 hover:bg-canvas">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.image ? <img src={preview(String(p.image))} alt="" className="h-11 w-16 rounded-xl object-cover" /> : <span className="h-11 w-16 rounded-xl bg-canvas" />}
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{String(p.title || "Untitled")}</span>
                    <span className="text-xs text-black/45">{String(p.type)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="space-y-3">
          <section className={cardClass}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium">Needs a look</h2>
              <span className={`rounded-full px-2.5 py-0.5 text-xs ${todo.length ? "bg-red-100 text-red-800" : "bg-lime-pop"}`}>{todo.length || "All good"}</span>
            </div>
            <ul className="mt-3 space-y-1">
              {todo.slice(0, 6).map(({ icon: Icon, tone, text, href }) => (
                <li key={text}>
                  <Link href={href} className="flex gap-3 rounded-2xl p-2 text-sm hover:bg-canvas">
                    <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${tone}`}><Icon className="size-4" /></span>
                    <span className="min-w-0 self-center break-words leading-snug">{text}</span>
                  </Link>
                </li>
              ))}
              {!todo.length && <li className="text-sm text-black/55">Nothing to fix. Nice work.</li>}
            </ul>
          </section>

          <section className={cardClass}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium">Recent publishes</h2>
              <Link href="/admin/history" className="text-sm hover:underline">History →</Link>
            </div>
            <ul className="mt-3 space-y-3">
              {records?.slice(0, 4).map((record) => {
                const { author, lines } = summarise(record.message);
                return (
                  <li key={record.id} className="flex gap-3 text-sm">
                    <span className="mt-1.5 size-2 shrink-0 rounded-full bg-lime-pop ring-4 ring-lime-pop/30" />
                    <span className="min-w-0">
                      <span className="block truncate">{lines.join(", ")}</span>
                      <span className="text-xs text-black/45">{when(record.date)}{author && ` · ${author}`}</span>
                    </span>
                  </li>
                );
              })}
              {records && !records.length && <li className="text-sm text-black/55">Nothing published yet.</li>}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
