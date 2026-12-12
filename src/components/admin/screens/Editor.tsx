"use client";

import { ArrowLeft, Lock, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { isStory, projectFields, SIDE_FIELDS, type Field } from "@/lib/admin/fields";
import { contentPath } from "@/lib/content/paths";
import { useAdmin, type Data } from "../AdminProvider";
import { Checklist } from "../Checklist";
import { canDelete, projectsIn } from "../content";
import { Fields } from "../Fields";
import { PageHeader, Pill, useConfirm } from "../kit";
import { cardClass, dangerClass } from "../ui";
import { useErrors } from "../useErrors";
import { projectState } from "./List";

const path = contentPath.projects;

export function EditScreen({ slug }: { slug: string }) {
  const { get, published, update, revision } = useAdmin();
  const confirm = useConfirm();
  const router = useRouter();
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

  return (
    // Remounting on revision resets the form after changes are discarded.
    <div key={revision}>
      <PageHeader
        title={String(project.title || "Untitled")}
        back={<Link href="/admin/projects" className="mb-3 inline-flex items-center gap-1.5 text-sm text-black/55 hover:text-black"><ArrowLeft className="size-4" /> All projects</Link>}
        hint={
          <span className="flex flex-wrap items-center gap-2">
            {project.hidden ? <Pill tone="hidden">Hidden</Pill> : null}
            {state === "live" ? !project.hidden && <Pill tone="live">Live</Pill> : <Pill tone={state}>{state === "new" ? "New, not published" : "Edited, not published"}</Pill>}
            <span>/work/{slug}</span>
          </span>
        }
      >
        {canDelete(slug) && <button type="button" className={dangerClass} onClick={() => void destroy()}><Trash2 className="size-4" /> Delete</button>}
      </PageHeader>

      {isStory(slug) && (
        <p className="mb-3 flex items-start gap-2 rounded-2xl bg-sky-50 px-4 py-3 text-sm text-sky-950">
          <Lock className="mt-0.5 size-4 shrink-0" /> This project has its own hand-built case study. The fields here change its card and details; the story itself is in the code.
        </p>
      )}
      <div className="mb-3"><Checklist path={path} data={data} fields={fields} prefix={prefix} /></div>

      <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className={`${cardClass} min-w-0`}>{form(fields.filter((f) => !SIDE_FIELDS.includes(f.name)))}</div>
        <div className={cardClass}>{form(fields.filter((f) => SIDE_FIELDS.includes(f.name)))}</div>
      </div>
    </div>
  );
}
