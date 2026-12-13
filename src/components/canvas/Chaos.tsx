"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FrameHandle } from "./Frame";
import type { Rect } from "./world";

/**
 * The button that should not be pressed. Once: everything blows apart and floats. Twice: gravity comes back and it all
 * crashes down. Three times: the file is put right.
 */
export type Stage = "calm" | "float" | "fall";

type Body = { x: number; y: number; r: number; vx: number; vy: number; vr: number };

export function useChaos({ apis, bounds, onStart, onFix }: {
  apis: React.RefObject<Record<string, FrameHandle>>;
  bounds: () => Rect;
  onStart: () => void;
  onFix: () => void;
}) {
  const [stage, setStage] = useState<Stage>("calm");
  const [burst, setBurst] = useState<{ n: number; word: string } | null>(null);
  const bodies = useRef<Record<string, Body>>({});
  const presses = useRef(0);
  const live = useRef({ bounds });
  useEffect(() => {
    live.current = { bounds };
  });

  useEffect(() => {
    if (stage === "calm") return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      const b = live.current.bounds();
      Object.keys(apis.current).forEach((id) => {
        const api = apis.current[id];
        const home = api.rect();
        const { held, ...pose } = api.pose();
        const body = (bodies.current[id] ||= { ...pose, vx: 0, vy: 0, vr: 0 });
        // In the visitor's hand: leave it be, and remember the throw.
        if (held) {
          body.vx = body.vx * 0.5 + ((pose.x - body.x) / Math.max(dt, 0.001)) * 0.5;
          body.vy = body.vy * 0.5 + ((pose.y - body.y) / Math.max(dt, 0.001)) * 0.5;
          Object.assign(body, pose);
          return;
        }
        Object.assign(body, pose);
        const left = home.x;
        const top = home.y;
        if (stage === "fall") body.vy += 2000 * dt;
        body.x += body.vx * dt;
        body.y += body.vy * dt;
        body.r += body.vr * dt;
        const bounce = stage === "fall" ? 0.4 : 0.96;
        if (left < b.x && body.vx < 0) body.vx *= -bounce;
        if (left + home.w > b.x + b.w && body.vx > 0) body.vx *= -bounce;
        if (top < b.y - 200 && body.vy < 0) body.vy *= -bounce;
        if (top + home.h > b.y + b.h && body.vy > 0) {
          body.vy *= -bounce;
          if (stage === "fall") {
            body.vx *= 0.82;
            body.vr *= 0.6;
            if (Math.abs(body.vy) < 90) body.vy = 0;
          }
        }
        api.put(body.x, body.y, body.r);
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [stage, apis]);

  const press = useCallback(() => {
    presses.current += 1;
    const next: Stage = stage === "calm" ? "float" : stage === "float" ? "fall" : "calm";
    setBurst({ n: presses.current, word: next === "float" ? "BOOM!" : next === "fall" ? "THUD!" : "PHEW!" });
    if (next === "float") {
      onStart();
      bodies.current = {};
      Object.keys(apis.current).forEach((id) => {
        const { x, y, r } = apis.current[id].pose();
        const pose = { x, y, r };
        const a = Math.random() * Math.PI * 2;
        const v = 300 + Math.random() * 450;
        bodies.current[id] = { ...pose, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vr: (Math.random() - 0.5) * 120 };
        apis.current[id].put(pose.x + Math.cos(a) * 30, pose.y + Math.sin(a) * 30, pose.r);
      });
    }
    setStage(next);
    if (next === "calm") onFix();
  }, [stage, apis, onStart, onFix]);

  return { stage, burst, press };
}

const LABELS: Record<Stage, string> = { calm: "Don't press", float: "Gravity!", fall: "Fix it" };

export function ChaosButton({ stage, burst, onPress }: { stage: Stage; burst: { n: number; word: string } | null; onPress: () => void }) {
  return (
    <>
      {burst && (
        <div key={burst.n} aria-hidden className="chaos-word pointer-events-none fixed inset-0 z-40 flex items-center justify-center">
          <span className="-rotate-6 border-4 border-[#0C0C0C] bg-butter px-8 py-3 text-[clamp(4rem,14vw,11rem)] font-bold italic leading-none tracking-tight text-[#0C0C0C] shadow-[12px_12px_0_#0C0C0C]">
            {burst.word}
          </span>
        </div>
      )}
      <button
        type="button"
        data-nodrag
        onClick={onPress}
        className="group fixed bottom-20 left-1/2 z-40 h-28 w-28 -translate-x-1/2 md:bottom-16"
      >
        <span aria-hidden className="sticker-turn cta-burst absolute -inset-3 bg-butter" />
        <span className="absolute inset-2 flex items-center justify-center rounded-full border-4 border-[#0C0C0C] bg-vermilion px-2 text-center text-[0.875rem] font-bold uppercase leading-tight text-white shadow-[0_8px_0_#0C0C0C] transition-[translate,box-shadow] group-hover:-translate-y-0.5 group-active:translate-y-2 group-active:shadow-[0_0_0_#0C0C0C]">
          {LABELS[stage]}
        </span>
      </button>
    </>
  );
}
