"use client";

/**
 * The website as it will look after publishing: this browser's drafts laid over the published files, drawn with the
 * same components as the live pages. The intro, page curtain and smooth scrolling are left out.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import AboutView from "@/components/about/AboutView";
import ContactView from "@/components/contact/ContactView";
import HomeView from "@/components/home/HomeView";
import TopBar from "@/components/TopBar";
import IndexView from "@/components/work/IndexView";
import ProjectView from "@/components/work/ProjectView";
import { loadSaved } from "@/lib/admin/saved";
import { previewContent, type Files } from "@/lib/content/preview";

type Loaded = ReturnType<typeof previewContent>;

/** The pages the admin can change; anything else (the Lab, the game) opens on the live website. */
const PAGES = /^\/(?:about|contact|work(?:\/[a-z0-9-]+)?)?$/;

async function loadFiles(): Promise<Files> {
  const response = await fetch("/api/admin/content", { cache: "no-store" });
  if (!response.ok) throw new Error("Could not load the preview. Are you still logged in?");
  return ((await response.json()) as { files: Files }).files;
}

export function PreviewSite({ projectName, email, initialPath, embed }: { projectName: string; email: string; initialPath: string; embed?: boolean }) {
  const [address, setAddress] = useState(initialPath);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [error, setError] = useState("");
  // Published files are fetched once; typing only re-reads the drafts.
  const files = useRef<Files | null>(null);

  const refresh = useCallback(
    async (full = true) => {
      try {
        if (full || !files.current) files.current = await loadFiles();
        setLoaded(previewContent(files.current, await loadSaved(projectName, email)));
        setError("");
      } catch (e) {
        setError((e as Error).message);
      }
    },
    [projectName, email],
  );

  useEffect(() => {
    // There is no opening sequence here, so the cover should not wait for one.
    window.__introDone = true;
    void refresh();
    // Coming back from the editing tab shows the latest edits.
    const onFocus = () => void refresh();
    // The editor beside the preview says when a draft has changed.
    const onMessage = (event: MessageEvent) => {
      if (event.origin === window.location.origin && event.data?.type === "cms:draft") void refresh(!!event.data.full);
    };
    if (!embed) window.addEventListener("focus", onFocus);
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("message", onMessage);
    };
  }, [refresh, embed]);

  const [path, hash] = address.split("#");
  const ready = !!loaded;
  useEffect(() => {
    if (!ready) return;
    const target = hash && document.getElementById(hash);
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [ready, path, hash]);

  if (error) return <p role="alert" className="p-8">{error}</p>;
  if (!loaded) return <p className="p-8">Preparing the preview…</p>;

  function follow(event: React.MouseEvent) {
    const href = (event.target as HTMLElement).closest("a")?.getAttribute("href");
    if (!href?.startsWith("/")) return;
    // Stay inside the preview instead of leaving for the live page.
    event.preventDefault();
    event.stopPropagation();
    if (PAGES.test(href.split("#")[0])) setAddress(href);
    else window.open(href, "_blank", "noopener");
  }

  const { site, projects, all, missing } = loaded;
  const content = { site, projects };
  const slug = path.startsWith("/work/") ? path.slice("/work/".length) : "";
  // A hidden project can still be previewed by opening it directly.
  const project = slug ? all.find((p) => p.slug === slug) : undefined;

  return (
    <div className="site-preview" onClickCapture={follow}>
      <TopBar site={site} preview={path} />
      <div key={path}>
        {project ? <ProjectView project={project} {...content} />
        : slug ? <p className="px-6 py-40">This project is not in your projects any more.</p>
        : path === "/about" ? <AboutView {...content} />
        : path === "/contact" ? <ContactView site={site} />
        : path === "/work" ? <IndexView {...content} />
        : <HomeView {...content} />}
      </div>
      {!embed && (
        <div role="status" className="fixed inset-x-0 bottom-4 z-[100] mx-auto w-fit max-w-[calc(100vw-2rem)] rounded-3xl bg-amber-300 px-5 py-2.5 text-sm text-black shadow-xl">
          <p className="flex flex-wrap items-center justify-center gap-x-4">
            <span>Preview: not published yet{project?.hidden ? " · this project is hidden from the website" : ""}</span>
            <button type="button" className="underline" onClick={() => void refresh()}>Refresh</button>
          </p>
          {missing.length > 0 && <p className="mt-1 max-w-xl text-xs">To fix before publishing: {missing.slice(0, 4).join(" · ")}{missing.length > 4 && ` and ${missing.length - 4} more`}</p>}
        </div>
      )}
    </div>
  );
}
