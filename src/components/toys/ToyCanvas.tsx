"use client";

import { useEffect, useRef } from "react";
import { createToy, type Options, type Pointer } from "./engines";
import type { ToyId } from "./list";

/** Runs one toy in a canvas that fills its box. As a preview it plays by itself. */
export default function ToyCanvas({ id, preview, word = "PARV", cut = false, reset = 0 }: { id: ToyId; preview?: boolean; word?: string; cut?: boolean; reset?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const options = useRef<Options>({ word, cut });
  useEffect(() => {
    options.current = { word, cut };
  }, [word, cut]);

  useEffect(() => {
    const canvas = ref.current!;
    const g = canvas.getContext("2d")!;
    const toy = createToy(id);
    const p: Pointer = { x: -999, y: -999, vx: 0, vy: 0, down: false, inside: false, clicked: false };
    const at = { x: -999, y: -999 };
    let w = 0;
    let h = 0;
    const size = () => {
      const nw = canvas.clientWidth;
      const nh = canvas.clientHeight;
      if (!nw || !nh || (nw === w && nh === h)) return;
      w = nw;
      h = nh;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      toy.resize(w, h);
    };
    const watch = new ResizeObserver(size);
    watch.observe(canvas);
    size();

    const move = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      at.x = e.clientX - r.left;
      at.y = e.clientY - r.top;
      p.inside = true;
    };
    const press = (e: PointerEvent) => {
      move(e);
      p.x = at.x;
      p.y = at.y;
      p.down = true;
      p.clicked = true;
      canvas.setPointerCapture(e.pointerId);
    };
    const lift = (e: PointerEvent) => {
      p.down = false;
      if (e.pointerType !== "mouse") p.inside = false;
    };
    const leave = () => (p.inside = false);
    if (!preview) {
      canvas.addEventListener("pointermove", move);
      canvas.addEventListener("pointerdown", press);
      canvas.addEventListener("pointerup", lift);
      canvas.addEventListener("pointercancel", lift);
      canvas.addEventListener("pointerleave", leave);
    }

    let raf = 0;
    const loop = (ms: number) => {
      raf = requestAnimationFrame(loop);
      if (!w) return;
      const t = ms / 1000;
      if (preview) {
        at.x = w * (0.5 + 0.38 * Math.sin(t * 0.8));
        at.y = h * (0.5 + 0.25 * Math.sin(t * 1.7));
        p.inside = true;
        // Now and then the preview gives its toy a tug.
        p.down = id !== "swarm" && t % 4 < 1.2;
      }
      p.vx = p.x < -900 ? 0 : at.x - p.x;
      p.vy = p.y < -900 ? 0 : at.y - p.y;
      p.x = at.x;
      p.y = at.y;
      toy.frame(g, p, options.current, t);
      p.clicked = false;
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      watch.disconnect();
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerdown", press);
      canvas.removeEventListener("pointerup", lift);
      canvas.removeEventListener("pointercancel", lift);
      canvas.removeEventListener("pointerleave", leave);
    };
  }, [id, preview, reset]);

  return <canvas ref={ref} role="img" aria-label={`${id} toy`} className={`block h-full w-full ${preview ? "pointer-events-none" : "cursor-crosshair touch-none"}`} />;
}
