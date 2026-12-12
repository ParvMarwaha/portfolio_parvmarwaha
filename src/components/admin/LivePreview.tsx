"use client";

/** The website beside the editor, updating as you type. */
import { Monitor, Smartphone } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAdmin } from "./AdminProvider";

const widths = { desktop: 1280, phone: 390 };

export function LivePreview({ url }: { url: string }) {
  const { publishState } = useAdmin();
  const frame = useRef<HTMLIFrameElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [device, setDevice] = useState<keyof typeof widths>("desktop");
  const [size, setSize] = useState({ width: 0, height: 0 });
  // Fixed for the life of the frame, so typing never reloads it.
  const [src] = useState(() => `/admin/preview?embed=1&path=${encodeURIComponent(url)}`);

  const send = useCallback((full: boolean) => {
    frame.current?.contentWindow?.postMessage({ type: "cms:draft", full }, window.location.origin);
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const onSaved = () => {
      clearTimeout(timer);
      timer = setTimeout(() => send(false), 300);
    };
    window.addEventListener("cms:saved", onSaved);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("cms:saved", onSaved);
    };
  }, [send]);

  // After publishing, the published files have changed too.
  const published = publishState.kind === "done" || publishState.kind === "deploying";
  useEffect(() => {
    if (published) send(true);
  }, [published, send]);

  useEffect(() => {
    const element = box.current!;
    const observer = new ResizeObserver(() => setSize({ width: element.clientWidth, height: element.clientHeight }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const width = widths[device];
  const scale = Math.min(1, size.width / width) || 1;

  return (
    <div className="flex h-full min-w-0 flex-col gap-2">
      <div className="flex items-center justify-center gap-1" role="group" aria-label="Screen size">
        {([["desktop", Monitor, "Computer"], ["phone", Smartphone, "Phone"]] as const).map(([key, Icon, label]) => (
          <button key={key} type="button" aria-pressed={device === key} onClick={() => setDevice(key)} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm ${device === key ? "bg-night text-white" : "bg-white text-black/60"}`}>
            <Icon className="size-4" /> {label}
          </button>
        ))}
      </div>
      <div ref={box} className="relative min-h-0 flex-1 overflow-hidden">
        <iframe
          ref={frame}
          src={src}
          title="Live preview of your website"
          className="absolute top-0 origin-top-left rounded-2xl border border-black/10 bg-white"
          style={{ width, height: size.height / scale, transform: `scale(${scale})`, left: Math.max(0, (size.width - width * scale) / 2) }}
        />
      </div>
    </div>
  );
}
