"use client";

/** All projects, in the order the website shows them. */
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, Copy, GripVertical, Images, Plus, Search } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useId, useState } from "react";
import { createProject, isStory, slugify } from "@/lib/admin/fields";
import { validateContent } from "@/lib/content/format";
import { contentPath } from "@/lib/content/paths";
import { useAdmin, type Data } from "../AdminProvider";
import { projectsIn } from "../content";
import { EmptyState, PageHeader, Pill } from "../kit";
import { accentClass, cardClass, iconButtonClass, inputClass, primaryClass } from "../ui";

const path = contentPath.projects;
const filters = ["All", "Not published", "Hidden"] as const;

/** How a project compares with what is on the website now. */
export function projectState(project: Data, live: Data | null): "new" | "edited" | "live" {
  const before = projectsIn(live).find((p) => p.slug === project.slug);
  if (!before) return "new";
  return JSON.stringify(before) === JSON.stringify(project) ? "live" : "edited";
}

export function ListScreen() {
  const { get, published, update, preview } = useAdmin();
  const router = useRouter();
  // The dashboard's "Add a project" opens the box straight away.
  const [creating, setCreating] = useState(useSearchParams().get("new") === "1");
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const dndId = useId();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  const data = get(path);
  if (!data) return <p className={cardClass}>This content file is damaged and needs fixing in the code.</p>;
  const projects = projectsIn(data);
  const live = published(path);
  const save = (next: Data[]) => update(path, { ...data, projects: next });
  const taken = (slug: string) => projects.some((p) => p.slug === slug);
  // Problems with the list as a whole, such as too few projects.
  const result = validateContent(path, data);
  const problems = result.ok ? [] : result.issues.filter((i) => i.field === "projects");

  const whole = filter === "All" && !query.trim();
  const shown = projects.filter((p) => {
    if (filter === "Hidden" && !p.hidden) return false;
    if (filter === "Not published" && projectState(p, live) === "live") return false;
    return String(p.title).toLowerCase().includes(query.trim().toLowerCase());
  });
  const move = (from: number, to: number) => to >= 0 && to < projects.length && save(arrayMove(projects, from, to));

  function create(event: React.FormEvent) {
    event.preventDefault();
    const slug = slugify(title);
    if (!slug) return setError("Use at least one letter or number.");
    if (taken(slug)) return setError("That name is already taken.");
    save([...projects, createProject(title.trim(), slug)]);
    router.push(`/admin/projects/${slug}`);
  }

  /** Copies a project. The copy starts hidden so it cannot go live by accident. */
  function duplicate(project: Data) {
    const copy = `${project.title} (copy)`;
    let slug = slugify(copy);
    for (let n = 2; taken(slug); n++) slug = slugify(`${project.title} copy ${n}`);
    save([...projects, { ...structuredClone(project), title: copy, slug, hidden: true }]);
    router.push(`/admin/projects/${slug}`);
  }

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    move(projects.findIndex((p) => p.slug === active.id), projects.findIndex((p) => p.slug === over.id));
  };

  return (
    <>
      <PageHeader title="Projects" hint="In the order they appear on your website. Drag to change it.">
        <button type="button" className={accentClass} onClick={() => setCreating(true)}><Plus className="size-4" /> New project</button>
      </PageHeader>

      {creating && (
        <form onSubmit={create} className="mb-3 flex flex-wrap items-end gap-3 rounded-3xl bg-white p-5 ring-2 ring-lime-pop">
          <label className="min-w-56 flex-1 text-sm font-medium">
            What is the new project called?
            <input autoFocus className={inputClass} value={title} maxLength={80} onChange={(e) => { setTitle(e.target.value); setError(""); }} />
          </label>
          <button className={primaryClass} disabled={!title.trim()}>Create</button>
          <button type="button" className="px-2 py-2.5 text-sm text-black/50" onClick={() => setCreating(false)}>Cancel</button>
          <p className="w-full text-xs text-black/50">Its web address is made from this name and stays the same afterwards, so links never break.</p>
          {error && <p role="alert" className="w-full text-sm text-red-700">{error}</p>}
        </form>
      )}

      {problems.map((p) => <p key={p.message} role="alert" className="mb-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{p.message}</p>)}

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-full bg-white p-1" role="group" aria-label="Filter">
          {filters.map((f) => (
            <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className={`rounded-full px-3.5 py-1.5 text-sm ${filter === f ? "bg-night text-white" : "text-black/60 hover:bg-canvas"}`}>{f}</button>
          ))}
        </div>
        <div className="relative ml-auto w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-black/40" />
          <input type="search" aria-label="Search projects" placeholder="Search projects" className="w-full rounded-full bg-white py-2 pl-10 pr-3 text-sm" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
      </div>

      {!shown.length && <EmptyState icon={<Images className="size-5" />} title="Nothing matches">Try another word or filter.</EmptyState>}

      <DndContext id={dndId} sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={shown.map((p) => String(p.slug))} strategy={verticalListSortingStrategy} disabled={!whole}>
          <ol className="space-y-2">
            {shown.map((project) => {
              const index = projects.indexOf(project);
              const state = projectState(project, live);
              return (
                <Row key={String(project.slug)} project={project} image={project.image ? preview(String(project.image)) : undefined} sortable={whole}>
                  <span className="hidden gap-1 sm:flex">
                    {!!project.hidden && <Pill tone="hidden">Hidden</Pill>}
                    {state !== "live" ? <Pill tone={state}>{state === "new" ? "New" : "Edited"}</Pill> : !project.hidden && <Pill tone="live">Live</Pill>}
                  </span>
                  {whole && (
                    <>
                      <button type="button" className={iconButtonClass} disabled={index === 0} aria-label={`Move ${project.title} up`} onClick={() => move(index, index - 1)}><ArrowUp className="size-4" /></button>
                      <button type="button" className={iconButtonClass} disabled={index === projects.length - 1} aria-label={`Move ${project.title} down`} onClick={() => move(index, index + 1)}><ArrowDown className="size-4" /></button>
                    </>
                  )}
                  {/* A case study's story is tied to its own address, so a copy would be an empty shell. */}
                  {!isStory(String(project.slug)) && (
                    <button type="button" className={`${iconButtonClass} max-sm:hidden`} aria-label={`Duplicate ${project.title}`} title="Duplicate" onClick={() => duplicate(project)}><Copy className="size-4" /></button>
                  )}
                </Row>
              );
            })}
          </ol>
        </SortableContext>
      </DndContext>
    </>
  );
}

function Row({ project, image, sortable, children }: { project: Data; image?: string; sortable: boolean; children: React.ReactNode }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: String(project.slug) });
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }} className={`flex items-center gap-2 rounded-3xl bg-white p-2 pr-3 ${isDragging ? "relative z-10 shadow-xl" : ""}`}>
      {sortable && (
        <button type="button" ref={setActivatorNodeRef} {...attributes} {...listeners} className="cursor-grab touch-none p-1 text-black/30 hover:text-black" aria-label={`Drag to reorder ${project.title}`}><GripVertical className="size-4" /></button>
      )}
      <Link href={`/admin/projects/${project.slug}`} className="group flex min-w-0 flex-1 items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {image ? <img src={image} alt="" loading="lazy" className="h-14 w-20 shrink-0 rounded-2xl bg-canvas object-cover sm:w-24" /> : <span className="flex h-14 w-20 shrink-0 items-center justify-center rounded-2xl bg-canvas text-[11px] text-black/40 sm:w-24">No cover</span>}
        <span className="min-w-0">
          <span className="block truncate font-medium group-hover:underline">{String(project.title || "Untitled")}</span>
          <span className="block truncate text-xs text-black/45">{String(project.type)} · {String(project.year)}</span>
        </span>
      </Link>
      <span className="flex shrink-0 items-center gap-1">{children}</span>
    </li>
  );
}
