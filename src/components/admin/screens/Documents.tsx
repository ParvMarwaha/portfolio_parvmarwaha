"use client";

/** All the website's words that are not a project: one file, edited as a page of cards. */
import { siteFields, siteGroups } from "@/lib/admin/fields";
import { contentPath } from "@/lib/content/paths";
import { useAdmin } from "../AdminProvider";
import { Checklist } from "../Checklist";
import { Fields } from "../Fields";
import { PageHeader } from "../kit";
import { cardClass } from "../ui";
import { useErrors } from "../useErrors";

export function TextScreen() {
  const { get, update, revision } = useAdmin();
  const path = contentPath.site;
  const data = get(path);
  const errors = useErrors(path, data);
  if (!data) return <p className={cardClass}>This content file is damaged and needs fixing in the code.</p>;
  return (
    // Remounting on revision resets the form after changes are discarded.
    <div key={revision}>
      <PageHeader title="Text & contact" hint="Everything you write on the website, apart from your projects." />
      <div className="mb-3"><Checklist path={path} data={data} fields={siteFields} /></div>
      <div className="columns-1 gap-3 xl:columns-2">
        {siteGroups.map((group) => (
          <section key={group.id} id={group.id} className={`${cardClass} mb-3 break-inside-avoid scroll-mt-4`}>
            <h2 className="text-lg font-medium">{group.title}</h2>
            {group.note && <p className="text-xs text-black/50">{group.note}</p>}
            <div className="mt-4">
              <Fields fields={group.fields} value={data} onChange={(next) => update(path, next)} errors={errors} />
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
