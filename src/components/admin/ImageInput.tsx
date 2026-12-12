"use client";

import { Image as ImageIcon, Upload } from "lucide-react";
import { useRef, useState } from "react";
import type { ImageRef } from "@/lib/content/schema";
import { useAdmin } from "./AdminProvider";
import { buttonClass, dangerClass, inputClass } from "./ui";

function useUploader(onUploaded: (srcs: string[]) => void) {
  const { upload } = useAdmin();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send(files: File[]) {
    setBusy(true);
    setError("");
    const done: string[] = [];
    for (const file of files) {
      try {
        done.push(await upload(file));
      } catch (e) {
        setError(`${file.name}: ${e instanceof Error ? e.message : "upload failed"}`);
      }
    }
    if (done.length) onUploaded(done);
    setBusy(false);
  }
  return { send, busy, error };
}

/** An area that accepts images dragged in from the computer. */
export function DropZone({ multiple, onUploaded, className = "", children }: { multiple?: boolean; onUploaded: (srcs: string[]) => void; className?: string; children: React.ReactNode }) {
  const { send, busy, error } = useUploader(onUploaded);
  const [over, setOver] = useState(false);
  return (
    <div>
      <div
        className={`relative ${className} ${over ? "outline-2 outline-dashed outline-night" : ""}`}
        onDragOver={(e) => {
          if (!e.dataTransfer.types.includes("Files")) return;
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          const files = Array.from(e.dataTransfer.files);
          if (files.length) void send(multiple ? files : files.slice(0, 1));
        }}
      >
        {children}
        {(over || busy) && <span className="absolute inset-0 flex items-center justify-center rounded-2xl bg-white/85 text-sm font-medium">{busy ? "Uploading…" : "Drop to upload"}</span>}
      </div>
      {error && <p role="alert" className="mt-1 text-sm text-red-700">{error}</p>}
    </div>
  );
}

export function UploadButton({ label, multiple, onUploaded }: { label: string; multiple?: boolean; onUploaded: (srcs: string[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const { send, busy, error } = useUploader(onUploaded);

  return (
    <div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        multiple={multiple}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = "";
          if (files.length) void send(files);
        }}
      />
      <button type="button" className={buttonClass} disabled={busy} onClick={() => input.current?.click()}>
        <Upload className="size-4" /> {busy ? "Uploading…" : label}
      </button>
      {error && <p role="alert" className="mt-1 text-sm text-red-700">{error}</p>}
    </div>
  );
}

/** Choose from images already on the website, or uploaded in this browser. */
export function LibraryButton({ multiple, onPick }: { multiple?: boolean; onPick: (srcs: string[]) => void }) {
  const { preview, uploaded } = useAdmin();
  const dialog = useRef<HTMLDialogElement>(null);
  const [images, setImages] = useState<string[] | null>(null);
  const [chosen, setChosen] = useState<string[]>([]);
  const [error, setError] = useState("");

  async function open() {
    setChosen([]);
    setError("");
    dialog.current?.showModal();
    try {
      const response = await fetch("/api/admin/images", { cache: "no-store" });
      if (!response.ok) throw new Error();
      const published = ((await response.json()) as { images: string[] }).images;
      setImages([...new Set([...uploaded(), ...published])]);
    } catch {
      setError("Could not load your images. Please try again.");
    }
  }

  function pick(src: string) {
    if (!multiple) {
      onPick([src]);
      dialog.current?.close();
    } else setChosen((list) => (list.includes(src) ? list.filter((s) => s !== src) : [...list, src]));
  }

  return (
    <>
      <button type="button" className={buttonClass} onClick={() => void open()}><ImageIcon className="size-4" /> Library</button>
      <dialog ref={dialog} aria-label="Image library" className="m-auto w-[min(48rem,92vw)] rounded-3xl p-5 backdrop:bg-black/40">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Image library</h2>
          <div className="flex gap-2">
            {multiple && (
              <button type="button" className={buttonClass} disabled={!chosen.length} onClick={() => { onPick(chosen); dialog.current?.close(); }}>
                Add {chosen.length || ""} selected
              </button>
            )}
            <button type="button" className={buttonClass} onClick={() => dialog.current?.close()}>Close</button>
          </div>
        </div>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        {!images && !error && <p className="text-sm text-neutral-600">Loading…</p>}
        {images && !images.length && <p className="text-sm text-neutral-600">No images uploaded yet.</p>}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {images?.map((src) => (
            <button key={src} type="button" aria-pressed={multiple ? chosen.includes(src) : undefined} onClick={() => pick(src)} className={`rounded-2xl border-2 p-1 text-left ${chosen.includes(src) ? "border-night bg-lime-pop" : "border-transparent hover:border-black/20"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview(src)} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-xl object-cover" />
              <span className="mt-1 block truncate text-xs text-neutral-600">{src.replace("/uploads/", "")}</span>
            </button>
          ))}
        </div>
      </dialog>
    </>
  );
}

export function ImageInput({ value, onChange, removable }: { value?: ImageRef; onChange: (value: ImageRef) => void; removable?: boolean }) {
  const { preview } = useAdmin();
  const image = value ?? { src: "", alt: "" };
  return (
    <div className="mt-1.5 max-w-md space-y-2">
      <DropZone onUploaded={([src]) => onChange({ ...image, src })} className="flex aspect-[16/10] w-full items-center justify-center overflow-hidden rounded-2xl bg-canvas">
        {image.src ? (
          // Drafts are not on the website yet, so next/image cannot be used here.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview(image.src)} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="flex flex-col items-center gap-2 text-xs text-black/45"><ImageIcon className="size-6" /> Drag a picture here</span>
        )}
      </DropZone>
      <div className="flex flex-wrap items-start gap-2">
        <UploadButton label={image.src ? "Replace" : "Upload image"} onUploaded={([src]) => onChange({ ...image, src })} />
        <LibraryButton onPick={([src]) => onChange({ ...image, src })} />
        {removable && image.src && (
          <button type="button" className={dangerClass} onClick={() => onChange({ src: "", alt: "" })}>Remove</button>
        )}
      </div>
      {image.src && (
        <label className="block text-xs font-medium text-black/60">
          Describe the image (for screen readers and search engines)
          <input className={inputClass} value={image.alt} onChange={(e) => onChange({ ...image, alt: e.target.value })} />
        </label>
      )}
    </div>
  );
}
