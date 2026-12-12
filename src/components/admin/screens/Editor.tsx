"use client";

import { ArrowLeft, Columns2, Eye, Lock, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { isStory, projectFields, SIDE_FIELDS, type Field } from "@/lib/admin/fields";
import { contentPath } from "@/lib/content/paths";
import { useAdmin, type Data } from "../AdminProvider";
import { Checklist } from "../Checklist";
import { canDelete, projectsIn } from "../content";
import { Fields } from "../Fields";
import { PageHeader, Pill, useConfirm } from "../kit";
import { SplitView } from "../SplitView";
import { accentClass, buttonClass, cardClass, dangerClass } from "../ui";
import { useErrors } from "../useErrors";
import { projectState } from "./List";

const path = contentPath.projects;
const HOME = "/#work";
/** What a hand-built case study does take from the admin. */
const ON_STORY_PAGE = ["gallery", "vimeo", "prototype"];

export function EditScreen({ slug }: { slug: string }) {
  const { get, published, update, revision } = useAdmin();
  const confirm = useConfirm();
  const router = useRouter();
  const [split, setSplit] = useState(false);
  const address = `/work/${slug}`;
  // A hand-built case study has its own words, so most fields only show on the project's card on the home page.
  const story = isStory(slug);
  const [page, setPage] = useState(story ? HOME : address);
  const data = get(path);
  const projects = projectsIn(data);
  const index = projects.findIndex((p) => p.slug === slug);
  const project = projects[index];
  const errors = useErrors(path, data);

  if (!data || !project) return <p className={cardClass}>This project could not be opened. It may have been deleted. <Link href="/admin/projects" className="underline">All projects</Link></p>;

  const save = (next: Data[]) => update(path, { ...data, projects: next });
  const prefix = `projects.${index}`;
  const fields = projectFields(slug);
  const form = (subset: Field[]) => (
    <Fields fields={subset} value={project} prefix={prefix} errors={errors} onChange={(next) => save(projects.map((p, i) => (i === index ? next : p)))} />
  );
  const state = projectState(project, published(path));

  async function destroy() {
    const ok = await confirm({ title: "Delete this project?", body: "It is removed from the website when you publish.", action: "Delete" });
    if (!ok) return;
    router.push("/admin/projects");
    save(projects.filter((_, i) => i !== index));
  }

  const main = form(fields.filter((f) => !SIDE_FIELDS.includes(f.name)));
  const side = form(fields.filter((f) => SIDE_FIELDS.includes(f.name)));
  const checklist = <Checklist path={path} data={data} fields={fields} prefix={prefix} />;
  const pill = state === "live" ? !project.hidden && <Pill tone="live">Live</Pill> : <Pill tone={state}>{state === "new" ? "New, not published" : "Edited, not published"}</Pill>;

  if (split) {
    return (
      <SplitView
        key={revision}
        title={String(project.title || "Untitled")}
        status={pill}
        pages={[{ label: "Its page", url: address }, { label: "Home page", url: HOME }]}
        page={page}
        onPage={setPage}
        slug={slug}
        onField={(field) => {
          const name = field.slice(prefix.length + 1).split(".")[0];
          if (story && name !== "image") setPage(ON_STORY_PAGE.includes(name) ? address : HOME);
        }}
        onDone={() => setSplit(false)}
      >
        {story && <p className="rounded-2xl bg-sky-50 px-4 py-3 text-sm text-sky-950">The name, summary and tools show on this project’s card on the home page. Its case study page has its own words, written in the code.</p>}
        {checklist}
        <div className={cardClass}>{side}</div>
        <div className={cardClass}>{main}</div>
      </SplitView>
    );
  }

  return (
    // Remounting on revision resets the form after changes are discarded.
    <div key={revision}>
      <PageHeader
        title={String(project.title || "Untitled")}
        back={<Link href="/admin/projects" className="mb-3 inline-flex items-center gap-1.5 text-sm text-black/55 hover:text-black"><ArrowLeft className="size-4" /> All projects</Link>}
        hint={
          <span className="flex flex-wrap items-center gap-2">
            {project.hidden ? <Pill tone="hidden">Hidden</Pill> : null}
            {pill}
            <span>{address}</span>
          </span>
        }
      >
        <button type="button" className={`${accentClass} max-lg:hidden`} onClick={() => setSplit(true)}><Columns2 className="size-4" /> Edit with live preview</button>
        <a className={`${buttonClass} lg:hidden`} href={`/admin/preview?path=${address}`} target="_blank" rel="noopener"><Eye className="size-4" /> Preview</a>
        {canDelete(slug) && <button type="button" className={dangerClass} onClick={() => void destroy()}><Trash2 className="size-4" /> Delete</button>}
      </PageHeader>

      {story && (
        <p className="mb-3 flex items-start gap-2 rounded-2xl bg-sky-50 px-4 py-3 text-sm text-sky-950">
          <Lock className="mt-0.5 size-4 shrink-0" /> This project has its own hand-built case study. The fields here change its card and details; the story itself is in the code.
        </p>
      )}
      <div className="mb-3">{checklist}</div>

      <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className={`${cardClass} min-w-0`}>{main}</div>
        <div className={cardClass}>{side}</div>
      </div>
    </div>
  );
}
