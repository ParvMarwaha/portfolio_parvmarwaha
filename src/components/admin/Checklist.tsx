"use client";

/** What still has to be filled in, with a click that takes you to it. */
import { Check, ChevronRight, CircleDashed } from "lucide-react";
import type { Field } from "@/lib/admin/fields";
import { validateContent } from "@/lib/content/format";
import { useAdmin, type Data } from "./AdminProvider";

/** Turns "about.lead" into "Opening line". */
function describe(fields: Field[], parts: string[]): string {
  const [name, ...rest] = parts;
  const matches = fields.filter((f) => f.name === name);
  const field = matches.find((f) => f.kind === "group" && rest.length) ?? matches[0];
  if (!field) return "Something on this screen";
  return field.kind === "group" && rest.length ? describe(field.fields, rest) : field.label;
}

/** Scrolls to the closest form field for a problem and puts the cursor in it. */
function jumpTo(issue: string) {
  const matches = [...document.querySelectorAll<HTMLElement>("[data-field]")].filter((element) => {
    const field = element.dataset.field!;
    return issue === field || issue.startsWith(`${field}.`);
  });
  const target = matches.sort((a, b) => b.dataset.field!.length - a.dataset.field!.length)[0];
  if (!target) return;
  target.scrollIntoView({ block: "center", behavior: "smooth" });
  target.querySelector<HTMLElement>("input:not([type=file]), textarea, select, button")?.focus({ preventScroll: true });
}

/** `prefix` narrows a file's problems to one item, such as "projects.3". */
export function Checklist({ path, data, fields, prefix = "" }: { path: string; data: Data; fields: Field[]; prefix?: string }) {
  const { flag } = useAdmin();
  const result = validateContent(path, data);
  const start = prefix ? `${prefix}.` : "";
  const issues = result.ok ? [] : result.issues.filter((i) => i.field.startsWith(start));
  if (!issues.length) {
    return (
      <p className="flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
        <Check className="size-4" /> Everything required is filled in.
      </p>
    );
  }
  const todo = new Map(issues.map((i) => [describe(fields, i.field.slice(start.length).split(".")), i]));
  return (
    <div className="rounded-2xl bg-amber-50 p-3">
      <p className="px-1 text-sm font-medium text-amber-950">Still needed before publishing ({todo.size})</p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {[...todo].map(([label, issue]) => (
          <li key={label}>
            <button
              type="button"
              title={issue.message}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm hover:bg-amber-100"
              onClick={() => {
                flag(path);
                setTimeout(() => jumpTo(issue.field), 120);
              }}
            >
              <CircleDashed className="size-3.5 text-amber-700" /> {label} <ChevronRight className="size-3.5 opacity-40" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
