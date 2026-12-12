"use client";

/** All the website's words that are not a project: one file, edited as a page of cards. */
import { Columns2 } from "lucide-react";
import { useState } from "react";
import { siteFields, siteGroups } from "@/lib/admin/fields";
import { contentPath } from "@/lib/content/paths";
import { useAdmin } from "../AdminProvider";
import { Checklist } from "../Checklist";
import { Fields } from "../Fields";
import { PageHeader, Pill } from "../kit";
import { SplitView } from "../SplitView";
import { accentClass, cardClass } from "../ui";
import { useErrors } from "../useErrors";

/** Where each card shows up on the website. Search text shows on no page. */
const pageOf: Record<string, string> = { home: "/", contact: "/contact", about: "/about" };
const pages = [{ label: "Home", url: "/" }, { label: "About", url: "/about" }, { label: "Contact", url: "/contact" }];

export function TextScreen() {
  const { get, update, revision, changes } = useAdmin();
  const [split, setSplit] = useState(false);
  const [page, setPage] = useState("/");
  const path = contentPath.site;
  const data = get(path);
  const errors = useErrors(path, data);
  if (!data) return <p className={cardClass}>This content file is damaged and needs fixing in the code.</p>;

  const checklist = <Checklist path={path} data={data} fields={siteFields} />;
  const cards = siteGroups.map((group) => (
    // Working on a card shows the page it belongs to, when the preview is open.
    <section key={group.id} id={group.id} onFocus={() => pageOf[group.id] && setPage(pageOf[group.id])} className={`${cardClass} mb-3 break-inside-avoid scroll-mt-4`}>
      <h2 className="text-lg font-medium">{group.title}</h2>
      {group.note && <p className="text-xs text-black/50">{group.note}</p>}
      <div className="mt-4">
        <Fields fields={group.fields} value={data} onChange={(next) => update(path, next)} errors={errors} />
      </div>
    </section>
  ));

  if (split) {
    const edited = changes.some((c) => c.path === path);
    return (
      <SplitView key={revision} title="Text & contact" status={edited ? <Pill tone="edited">Edited, not published</Pill> : <Pill tone="live">Live</Pill>} pages={pages} page={page} onPage={setPage} onDone={() => setSplit(false)}>
        {checklist}
        {cards}
      </SplitView>
    );
  }
  return (
    // Remounting on revision resets the form after changes are discarded.
    <div key={revision}>
      <PageHeader title="Text & contact" hint="Everything you write on the website, apart from your projects.">
        <button type="button" className={`${accentClass} max-lg:hidden`} onClick={() => setSplit(true)}><Columns2 className="size-4" /> Edit with live preview</button>
      </PageHeader>
      <div className="mb-3">{checklist}</div>
      <div className="columns-1 gap-3 xl:columns-2">{cards}</div>
    </div>
  );
}
