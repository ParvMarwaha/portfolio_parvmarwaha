"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createEngine } from "@/components/patch/engine";
import { build, PRESETS } from "@/components/patch/PatchLab";
import ToyCanvas from "./ToyCanvas";
import { TOYS } from "./list";

const W = 1240;
const H = 800;
// Where each card sits on the board.
const SPOTS = [
  { x: 0, y: 40, w: 560, h: 380 },
  { x: 640, y: 0, w: 440, h: 320 },
  { x: 80, y: 500, w: 440, h: 300 },
  { x: 600, y: 390, w: 640, h: 390 },
];

/** The visual maker's card: one of its scenes, running. */
function MakerPreview() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const engine = createEngine(ref.current!);
    if (!engine) return;
    engine.resize(640, 440);
    const nodes = build(PRESETS[0].nodes, { w: 1200, h: 800, small: false });
    let raf = 0;
    const loop = (ms: number) => {
      raf = requestAnimationFrame(loop);
      engine.render(nodes, ms / 1000, [0.5 + 0.2 * Math.sin(ms / 2400), 0.45], null, 0);
      engine.show("out");
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      engine.dispose();
    };
  }, []);
  return <canvas ref={ref} aria-hidden className="block h-full w-full object-cover" />;
}

const CARDS = [
  { id: "maker", href: "/lab", title: "Visual maker", note: "Wire blocks together and make your own picture.", view: <MakerPreview /> },
  ...TOYS.map((t) => ({ id: t.id, href: `/lab/experiments/${t.id}`, title: t.title, note: t.note, view: <ToyCanvas id={t.id} preview /> })),
];

function Card({ c, style, onClick }: { c: (typeof CARDS)[number]; style?: React.CSSProperties; onClick?: (e: React.MouseEvent) => void }) {
  return (
    <Link href={c.href} draggable={false} onClick={onClick} style={style} className="group flex flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#101014] shadow-[0_30px_60px_rgba(0,0,0,0.6)] transition-[translate,border-color] duration-300 hover:-translate-y-2 hover:border-white">
      <span className="relative block min-h-0 flex-1 bg-black">{c.view}</span>
      <span className="flex items-center justify-between gap-3 px-5 py-4">
        <span>
          <span className="block text-[1.0625rem] font-medium">{c.title}</span>
          <span className="block text-[0.8125rem] text-white/55">{c.note}</span>
        </span>
        <span aria-hidden className="shrink-0 whitespace-nowrap rounded-full bg-white px-4 py-2 text-[0.8125rem] font-semibold text-black transition-colors group-hover:bg-[#ffd866]">
          Play →
        </span>
      </span>
    </Link>
  );
}

/** The experiments laid out on a board you drag around (on a phone, one column). */
export default function ExperimentsCanvas() {
  const stage = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<{ x: number; y: number; k: number; small: boolean } | null>(null);
  const dragged = useRef(false);

  useEffect(() => {
    const el = stage.current!;
    const fit = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      const k = Math.max(0.55, Math.min(1.1, (w - 80) / W, (h - 190) / H));
      setView({ x: (w - W * k) / 2, y: 130 + Math.max(0, (h - 170 - H * k) / 2), k, small: w < 760 });
    };
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    // Scrolling moves the board.
    const wheel = (e: WheelEvent) => {
      if (el.clientWidth < 760) return;
      e.preventDefault();
      setView((v) => v && { ...v, x: v.x - e.deltaX, y: v.y - e.deltaY });
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      watch.disconnect();
      el.removeEventListener("wheel", wheel);
    };
  }, []);

  const grab = (e: React.PointerEvent) => {
    if (!view || view.small || e.button !== 0) return;
    const from = { px: e.clientX, py: e.clientY, x: view.x, y: view.y };
    dragged.current = false;
    const move = (m: PointerEvent) => {
      const dx = m.clientX - from.px;
      const dy = m.clientY - from.py;
      dragged.current ||= Math.hypot(dx, dy) > 6;
      setView((v) => v && { ...v, x: from.x + dx, y: from.y + dy });
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };
  // A drag that ends on a card is not a click on it.
  const guard = (e: React.MouseEvent) => {
    if (dragged.current) e.preventDefault();
  };

  return (
    <main className="fixed inset-0 overflow-hidden bg-[#08080c] text-white select-none">
      <div
        ref={stage}
        onPointerDown={grab}
        data-lenis-prevent
        className={`h-full w-full ${view?.small ? "overflow-y-auto" : "cursor-grab active:cursor-grabbing"}`}
        style={view && !view.small ? { backgroundImage: "radial-gradient(rgba(255,255,255,0.16) 1px, transparent 1px)", backgroundSize: `${28 * view.k}px ${28 * view.k}px`, backgroundPosition: `${view.x}px ${view.y}px` } : undefined}
      >
        {view &&
          (view.small ? (
            <div className="flex flex-col gap-5 px-3 pb-10 pt-32">
              {CARDS.map((c) => (
                <Card key={c.id} c={c} style={{ height: "19rem", flexShrink: 0 }} />
              ))}
            </div>
          ) : (
            <div className="absolute left-0 top-0 origin-top-left" style={{ width: W, height: H, translate: `${view.x}px ${view.y}px`, scale: String(view.k) }}>
              <svg aria-hidden className="absolute inset-0 overflow-visible" width={W} height={H}>
                <path d="M560 230 C610 230 590 160 640 160 M300 420 C300 470 300 450 300 500 M860 320 C860 360 900 350 900 390 M520 650 C560 650 560 585 600 585" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2" strokeDasharray="6 8" className="lab-march" />
              </svg>
              {CARDS.map((c, i) => (
                <Card key={c.id} c={c} onClick={guard} style={{ position: "absolute", left: SPOTS[i].x, top: SPOTS[i].y, width: SPOTS[i].w, height: SPOTS[i].h }} />
              ))}
            </div>
          ))}
      </div>

      <nav aria-label="Site" className="absolute left-5 top-5 flex gap-3 max-md:left-3 max-md:top-3 max-md:gap-2">
        <Link href="/lab" className="rounded-full bg-white px-5 py-2.5 text-[0.8125rem] font-semibold text-black">
          ← Back to Lab
        </Link>
        <Link href="/" className="rounded-full border border-white/20 bg-[#101014]/85 px-5 py-2.5 text-[0.8125rem] font-medium backdrop-blur hover:border-white">
          Back to site
        </Link>
      </nav>
      <div className="pointer-events-none absolute left-5 top-[5.25rem] max-md:left-3 max-md:top-[4.25rem] [text-shadow:0_1px_8px_#000]">
        <h1 className="text-[1.5rem] font-medium tracking-tight">Experiments</h1>
        <p className="mt-0.5 text-[0.8125rem] text-white/75">{view?.small ? "Tap one to play." : "Drag the board around. Click one to play."}</p>
      </div>
    </main>
  );
}
