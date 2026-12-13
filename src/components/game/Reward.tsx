"use client";

import Cta from "@/components/ui/Cta";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { site } from "@/content/site";
import type { GameState } from "./engine";

/*
 * What you get for beating the game. A "run" is one go from the first launch; losing it, restarting it or walking
 * away from it uses it up. Win on run number one and the card is gold; win later and it is silver. It all lives in
 * this browser, so it is a friendly trophy, not proof.
 */

const RUNS = "pm-break-runs";
const LIVE = "pm-break-live";
const REWARD = "pm-break-reward";

export interface Reward {
  gold: boolean;
  flawless: boolean;
  run: number;
  score: number;
  date: string;
  code: string;
}

const get = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const put = (k: string, v: string | null) => {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch {}
};

const changed = new Set<() => void>();
const subscribe = (f: () => void) => {
  changed.add(f);
  return () => changed.delete(f);
};

export function useRuns() {
  const saved = useSyncExternalStore(subscribe, () => get(REWARD), () => null);
  const reward: Reward | null = saved ? (JSON.parse(saved) as Reward) : null;
  const lives = useRef(3);
  const lost = useRef(false);

  const spend = useCallback(() => {
    if (!get(LIVE)) return;
    put(RUNS, String(Number(get(RUNS) || 0) + 1));
    put(LIVE, null);
  }, []);

  // A run left half way (closed tab, another page) counts too.
  useEffect(() => {
    spend();
    return spend;
  }, [spend]);

  const watch = useCallback(
    (s: GameState) => {
      const started = s.score > 0 && s.status !== "won" && s.status !== "lost";
      if (started && !get(LIVE)) {
        put(LIVE, "1");
        lost.current = false;
      }
      if (s.lives < lives.current) lost.current = true;
      lives.current = s.lives;
      if (s.status === "lost") spend();
      if (s.status === "won" && get(LIVE)) {
        const run = Number(get(RUNS) || 0) + 1;
        const earned: Reward = {
          gold: run === 1,
          flawless: !lost.current,
          run,
          score: s.score,
          date: new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
          code: `BTG-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${String(s.score).padStart(4, "0")}`,
        };
        const best = get(REWARD);
        // a gold card is never replaced by a silver one
        if (!best || earned.gold || !(JSON.parse(best) as Reward).gold) put(REWARD, JSON.stringify(earned));
        put(RUNS, String(run));
        put(LIVE, null);
        changed.forEach((f) => f());
      }
    },
    [spend]
  );

  return { reward, watch, abandon: spend };
}

function paint(canvas: HTMLCanvasElement, r: Reward) {
  const g = canvas.getContext("2d")!;
  const W = canvas.width;
  const H = canvas.height;
  const metal = g.createLinearGradient(0, 0, W, H);
  const stops = r.gold ? ["#8a6a1f", "#f7dc8a", "#b98f2e", "#fff3c4", "#8a6a1f"] : ["#6d727c", "#e9ecf2", "#8d929c", "#ffffff", "#6d727c"];
  stops.forEach((c, i) => metal.addColorStop(i / (stops.length - 1), c));
  g.fillStyle = metal;
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#0b0b0d";
  g.fillRect(18, 18, W - 36, H - 36);
  g.strokeStyle = "rgba(255,255,255,0.14)";
  g.beginPath();
  g.arc(W * 0.76, H * 0.46, 250, 0, Math.PI * 2);
  g.moveTo(W * 0.76, 18);
  g.lineTo(W * 0.76, H - 18);
  g.moveTo(18, H * 0.46);
  g.lineTo(W - 18, H * 0.46);
  g.stroke();
  // the wall, broken
  for (let y = 0; y < 5; y++) {
    for (let x = 0; x < 6; x++) {
      if ((x * 7 + y * 5) % 4 === 0) continue;
      g.fillStyle = (x + y) % 3 === 0 ? metal : "rgba(255,255,255,0.12)";
      g.fillRect(W * 0.76 - 189 + x * 64, H * 0.46 - 98 + y * 40, 56, 30);
    }
  }
  const sans = getComputedStyle(document.body).fontFamily;
  g.fillStyle = metal;
  g.font = `600 30px ${sans}`;
  g.fillText(r.gold ? "GOLD CARD · FIRST TRY" : `SILVER CARD · TRY ${r.run}`, 70, 100);
  g.fillStyle = "#f1eee7";
  g.font = `700 112px ${sans}`;
  g.fillText("I broke", 66, 290);
  g.fillText("the grid.", 66, 400);
  g.font = `500 30px ${sans}`;
  g.fillStyle = "rgba(241,238,231,0.75)";
  g.fillText(`Score ${r.score}${r.flawless ? "  ·  without losing a ball" : ""}`, 70, 470);
  g.fillText(`${r.date}  ·  ${r.code}`, 70, H - 70);
  g.textAlign = "right";
  g.fillStyle = metal;
  g.fillText(`Off hours · ${site.name}`, W - 70, H - 70);
  g.textAlign = "left";
}

/** The card, tilting under the pointer with a sheen across it. Save it as a picture, or send it to me. */
export function RewardCard({ reward, onClose }: { reward: Reward; onClose: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [url, setUrl] = useState("");

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    paint(c, reward);
    const t = window.setTimeout(() => setUrl(c.toDataURL("image/png")));
    return () => window.clearTimeout(t);
  }, [reward]);

  const tilt = (e: React.PointerEvent) => {
    const el = card.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(900px) rotateY(${x * 16}deg) rotateX(${-y * 16}deg)`;
    el.style.setProperty("--sheen", `${50 + x * 120}%`);
  };

  const mail = `mailto:${site.email}?subject=${encodeURIComponent(`I broke the grid (${reward.code})`)}&body=${encodeURIComponent(
    `Hi Parv,\n\nI cleared Break the Grid${reward.gold ? " on my first try" : ` on try ${reward.run}`} with ${reward.score} points.\nCard: ${reward.code}\n`
  )}`;

  return (
    <div className="fixed inset-0 z-[70] flex flex-col items-center justify-center gap-8 bg-black/85 p-5 text-white" role="dialog" aria-label="Your winner's card">
      <div ref={card} onPointerMove={tilt} className="reward relative w-full max-w-[42rem] overflow-hidden shadow-[0_40px_90px_-30px_rgba(0,0,0,0.9)]">
        <canvas ref={canvas} width={1200} height={750} className="block h-auto w-full" />
        <span className="reward-sheen pointer-events-none absolute inset-0" aria-hidden />
      </div>
      <div className="flex flex-wrap justify-center gap-5">
        {url && <Cta href={url} download={`break-the-grid-${reward.code}.png`} dark>Save the card</Cta>}
        <Cta href={mail} plain dark>Send it to me</Cta>
        <button type="button" onClick={onClose} className="px-4 py-3 text-[0.875rem] text-white/70 hover:text-white">
          Close
        </button>
      </div>
    </div>
  );
}
