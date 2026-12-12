"use client";

/** Renders a form from the field descriptions in lib/admin/fields. */
import { Image as ImageIcon } from "lucide-react";
import { useId } from "react";
import type { Field } from "@/lib/admin/fields";
import { DropZone, LibraryButton, UploadButton } from "./ImageInput";
import { SortableList } from "./SortableList";
import { useAdmin, type Data } from "./AdminProvider";
import { buttonClass, helpClass, inputClass, labelClass } from "./ui";

export type Errors = Record<string, string>;

const join = (prefix: string, name: string | number) => (prefix ? `${prefix}.${name}` : String(name));
const hasError = (errors: Errors, prefix: string) => Object.keys(errors).some((k) => k === prefix || k.startsWith(`${prefix}.`));

/** Tall enough to show every line, counting the ones that wrap. */
const lineRows = (lines: string[]) => Math.min(12, Math.max(3, lines.reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / 55)), 1)));

export function Fields({ fields, value, onChange, errors, prefix = "" }: { fields: Field[]; value: Data; onChange: (value: Data) => void; errors: Errors; prefix?: string }) {
  return (
    <div className="space-y-5">
      {fields.map((field) => (
        // data-field lets the checklist scroll to a field.
        <div key={field.name} data-field={join(prefix, field.name)}>
          <FieldInput field={field} value={value[field.name]} onChange={(next) => onChange({ ...value, [field.name]: next })} errors={errors} path={join(prefix, field.name)} />
        </div>
      ))}
    </div>
  );
}

function FieldInput({ field, value, onChange, errors, path }: { field: Field; value: unknown; onChange: (value: unknown) => void; errors: Errors; path: string }) {
  const id = useId();
  const { preview } = useAdmin();
  const error = errors[path];
  const help = field.help && <p className={helpClass}>{field.help}</p>;
  const problem = error && <p role="alert" className="mt-1 text-sm font-medium text-red-700">{error}</p>;
  const shared = { id, className: inputClass, "aria-invalid": !!error };

  if (field.kind === "checkbox") {
    return (
      <div>
        <label className="flex items-center gap-3 rounded-2xl bg-canvas/70 p-3 text-sm font-medium">
          <input className="size-4 accent-black" type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked || undefined)} />
          {field.label}
        </label>
        {help}
      </div>
    );
  }

  if (field.kind === "group") {
    return (
      <fieldset>
        <legend className="sr-only">{field.label}</legend>
        <Fields fields={field.fields} value={(value as Data) ?? {}} onChange={onChange} errors={errors} prefix={path} />
      </fieldset>
    );
  }

  if (field.kind === "checks") {
    const chosen = (value as string[]) ?? [];
    return (
      <fieldset>
        <legend className={labelClass}>{field.label}</legend>
        {help}
        <div className="mt-2 flex flex-wrap gap-2">
          {field.options.map((option) => (
            <label key={option} className="flex items-center gap-2 rounded-full bg-canvas/70 px-3 py-1.5 text-sm">
              <input
                className="size-4 accent-black"
                type="checkbox"
                checked={chosen.includes(option)}
                onChange={(e) => {
                  const next = field.options.filter((o) => (o === option ? e.target.checked : chosen.includes(o)));
                  onChange(next.length ? next : undefined);
                }}
              />
              {option}
            </label>
          ))}
        </div>
        {problem}
      </fieldset>
    );
  }

  if (field.kind === "slots") {
    const images = (value as string[]) ?? [];
    return (
      <div>
        <p className={labelClass}>{field.label}</p>
        {help}
        {problem}
        <div className="mt-2 grid gap-4 sm:grid-cols-2">
          {field.slots.map(({ index, label }) => (
            <div key={index} role="group" aria-label={label}>
              <p className="text-xs font-medium text-black/60">{label}</p>
              <Picture src={images[index] ?? ""} onChange={(src) => onChange(images.map((x, i) => (i === index ? src : x)))} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (field.kind === "list") {
    const items = (value as Data[]) ?? [];
    return (
      <div>
        <p className={labelClass}>{field.label}</p>
        {help}
        {problem}
        <div className="mt-2">
          <SortableList<Data>
            items={items}
            onChange={onChange}
            itemName={field.itemName}
            title={(item) => String(item[field.titleKey] || `New ${field.itemName}`)}
            subtitle={(item) => String(item.href || "")}
            forceOpen={(i) => hasError(errors, join(path, i))}
            render={(item, i) => (
              <Fields fields={field.fields} value={item} errors={errors} prefix={join(path, i)} onChange={(next) => onChange(items.map((x, j) => (j === i ? next : x)))} />
            )}
            addControl={(add) => (
              <button type="button" className={buttonClass} onClick={() => add(field.create())}>+ Add {field.itemName}</button>
            )}
          />
        </div>
      </div>
    );
  }

  if (field.kind === "images") {
    const images = (value as string[]) ?? [];
    return (
      <div>
        <p className={labelClass}>{field.label}</p>
        {help}
        {problem}
        <div className="mt-2">
          <SortableList<string>
            items={images}
            onChange={onChange}
            itemName="picture"
            title={(_, i) => `Picture ${i + 1}`}
            thumbnail={(image) => preview(image)}
            forceOpen={(i) => hasError(errors, join(path, i))}
            render={(image, i) => <Picture src={image} onChange={(next) => onChange(images.map((x, j) => (j === i ? next : x)))} />}
            addControl={() => (
              <DropZone multiple onUploaded={(srcs) => onChange([...images, ...srcs])} className="rounded-2xl border border-dashed border-black/15 p-4">
                <p className="mb-2 text-sm text-black/55">Drag pictures here, or</p>
                <div className="flex flex-wrap items-start gap-2">
                  <UploadButton label="Add images" multiple onUploaded={(srcs) => onChange([...images, ...srcs])} />
                  <LibraryButton multiple onPick={(srcs) => onChange([...images, ...srcs])} />
                </div>
              </DropZone>
            )}
          />
        </div>
      </div>
    );
  }

  if (field.kind === "image") {
    return (
      <div role="group" aria-label={field.label}>
        <p className={labelClass}>{field.label}</p>
        {help}
        <Picture src={(value as string) ?? ""} onChange={onChange} />
        {problem}
      </div>
    );
  }

  return (
    <div>
      <label htmlFor={id} className={labelClass}>{field.label}</label>
      {field.kind === "textarea" ? (
        <textarea {...shared} rows={4} value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)} />
      ) : field.kind === "select" ? (
        <select {...shared} value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)}>
          {field.options.map((o) => <option key={o}>{o}</option>)}
        </select>
      ) : field.kind === "number" ? (
        <input {...shared} type="number" value={typeof value === "number" ? value : ""} onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))} />
      ) : field.kind === "lines" ? (
        <textarea {...shared} rows={lineRows((value as string[]) ?? [])} value={((value as string[]) ?? []).join("\n")} onChange={(e) => onChange(e.target.value.split("\n"))} />
      ) : field.kind === "color" ? (
        <input {...shared} className="mt-1.5 block h-11 w-20 rounded-xl border border-black/10 bg-white p-1" type="color" value={(value as string) || "#000000"} onChange={(e) => onChange(e.target.value.toUpperCase())} />
      ) : (
        <input {...shared} type="text" value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)} />
      )}
      {help}
      {problem}
    </div>
  );
}

/** One picture. The site stores only its address and writes the description itself, from the project's name. */
function Picture({ src, onChange }: { src: string; onChange: (src: string) => void }) {
  const { preview } = useAdmin();
  return (
    <div className="mt-1.5 max-w-md space-y-2">
      <DropZone onUploaded={([next]) => onChange(next)} className="flex aspect-[16/10] w-full items-center justify-center overflow-hidden rounded-2xl bg-canvas">
        {src ? (
          // Drafts are not on the website yet, so next/image cannot be used here.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview(src)} alt="" loading="lazy" className="h-full w-full object-contain" />
        ) : (
          <span className="flex flex-col items-center gap-2 text-xs text-black/45"><ImageIcon className="size-6" /> Drag a picture here</span>
        )}
      </DropZone>
      <div className="flex flex-wrap items-start gap-2">
        <UploadButton label={src ? "Replace" : "Upload picture"} onUploaded={([next]) => onChange(next)} />
        <LibraryButton onPick={([next]) => onChange(next)} />
      </div>
    </div>
  );
}
