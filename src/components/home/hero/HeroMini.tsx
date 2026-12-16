"use client";

import { useEffect, useRef, useState } from "react";
import { site as liveSite } from "@/content/site";
import type { ContentProps } from "@/content/projects";
import { createMini, type Look, type Mini } from "@/components/draft/mini";
import { Ticker } from "@/components/draft/Draft";
import Cta from "@/components/ui/Cta";
import { getLenis, rem } from "@/utils/lenis";

declare global {
  interface Window {
    /** False only while the opening is playing; the script in <head> sets it. */
    __introDone?: boolean;
  }
}

/** The four cards, and what the little one says for each. */
const CARDS = [
  { name: "UI/UX", shout: "UI/UX!", burst: "#1537E0", on: "#FFFFFF", say: "I can do UI/UX for you!", tone: "bg-cobalt text-white", tilt: "-rotate-6" },
  { name: "Brand identity", shout: "BRAND!", burst: "#FFD84D", on: "#0C0C0C", say: "I can build your brand identity!", tone: "bg-butter text-[#0C0C0C]", tilt: "-rotate-2" },
  { name: "Motion", shout: "MOTION!", burst: "#DA1F2C", on: "#FFFFFF", say: "I can make it move for you!", tone: "bg-vermilion text-white", tilt: "rotate-2" },
  { name: "Code", shout: "CODE!", burst: "#0C0C0C", on: "#FFD84D", say: "And I ship the code too.", tone: "bg-[#0C0C0C] text-white", tilt: "rotate-6" },
];
/**
 * The opening: the little one puts itself together, one material at a time, on a ground that changes with it, while
 * the note underneath complains about the work involved.
 */
const STAGES = [
  { ground: "#0C0C0C", ink: "#FFFFFF", star: "#1537E0", line: "Downloading curls… 1 of 4,000" },
  { ground: "#FFD84D", ink: "#0C0C0C", star: "#FFFFFF", line: "Squishing me into shape. Ouch." },
  { ground: "#1537E0", ink: "#FFFFFF", star: "#DA1F2C", line: "Polishing my ego…" },
];
/** The site's star, round the origin. */
const STAR = Array.from({ length: 24 }, (_, i) => {
  const a = (i / 24) * Math.PI * 2 - Math.PI / 2;
  const r = i % 2 ? 62 : 100;
  return `${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`;
}).join(" ");

const HELLO = "Hi, I'm Parv. Pull my head!";
/** The three ways it can be made (chrome is how it arrives), and what it says on changing. */
const LOOKS: { id: Look; name: string; say: string }[] = [
  { id: "chrome", name: "Chrome", say: "Ooh, shiny me!" },
  { id: "ascii", name: "ASCII", say: "Now I'm all text!" },
  { id: "clay", name: "Clay", say: "Soft clay mode." },
];

const clock = () => Date.now();

/** A comic starburst: long and short points in turn. */
const BURST = `polygon(${Array.from({ length: 32 }, (_, i) => {
  const a = (i / 32) * Math.PI * 2;
  const r = i % 2 ? 33 + (i % 3) * 2 : 50 - (i % 5) * 1.5;
  return `${(50 + r * Math.cos(a)).toFixed(1)}% ${(50 + r * Math.sin(a)).toFixed(1)}%`;
}).join(",")})`;
/** Where the bits fly when a card is picked. */
const BITS = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2 + 0.2;
  const far = 15 + (i % 3) * 5;
  return { x: `${(Math.cos(a) * far).toFixed(1)}rem`, y: `${(Math.sin(a) * far * 0.8).toFixed(1)}rem`, r: `${(i % 2 ? 1 : -1) * (140 + i * 20)}deg`, shape: ["✳︎", "■", "▲", "●"][i % 4] };
});

/** The home hero: a toy version of me says what I can do, and changes what it is made of when its head is pulled. */
export default function HeroMini({ site = liveSite, look: first_ = "chrome" }: ContentProps & { look?: Look }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  const [first, ...rest] = site.name.split(" ");
  const miniRef = useRef<Mini | null>(null);
  const picked = useRef(0);
  const pokes = useRef<number[]>([]);
  const [card, setCard] = useState(-1);
  const [line, setLine] = useState(HELLO);
  const [typed, setTyped] = useState("");
  const [look, setLook] = useState<Look>(first_);
  const lookRef = useRef<Look>(first_);
  // The opening plays once a visit; the script in <head> has already decided whether this is that time.
  const [intro, setIntro] = useState<"on" | "open" | "off">("on");
  const [stage, setStage] = useState(0);
  const count = useRef<HTMLSpanElement>(null);
  const skip = useRef<() => void>(() => {});
  const tagRef = useRef<HTMLDivElement>(null);
  const springRef = useRef<SVGPathElement>(null);

  const change = () => {
    const next = LOOKS[(LOOKS.findIndex((l) => l.id === lookRef.current) + 1) % LOOKS.length];
    lookRef.current = next.id;
    picked.current = clock();
    miniRef.current?.become(next.id);
    // The backdrop changes as its back is turned.
    window.setTimeout(() => {
      setLook(next.id);
      setLine(next.say);
    }, 550);
  };

  const say = (n: number) => {
    setCard(n);
    setLine(CARDS[n].say);
    miniRef.current?.prop(n);
  };
  const pick = (n: number) => {
    picked.current = clock();
    say(n);
  };

  // Types the line out, moving the mouth along with it.
  useEffect(() => {
    let i = 0;
    let timer = 0;
    const begin = () => {
      miniRef.current?.talk(line.length * 0.045);
      timer = window.setInterval(() => {
        i += 1;
        setTyped(line.slice(0, i));
        if (i >= line.length) window.clearInterval(timer);
      }, 45);
    };
    if (window.__introDone === false) window.addEventListener("intro:done", begin, { once: true });
    else begin();
    return () => {
      window.removeEventListener("intro:done", begin);
      window.clearInterval(timer);
    };
  }, [line]);

  // Left alone, it goes through the cards by itself.
  useEffect(() => {
    let n = -1;
    const timer = window.setInterval(() => {
      if (clock() - picked.current < 8000) return;
      n = (n + 1) % CARDS.length;
      say(n);
    }, 4200);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;
    const opening = window.__introDone === false;
    const mini = createMini(canvas, opening ? "ascii" : lookRef.current);

    const timers: number[] = [];
    const at_ = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
    let raf = 0;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      try {
        sessionStorage.setItem("pm-intro", "1");
      } catch {}
      window.__introDone = true;
      window.dispatchEvent(new Event("intro:done"));
      getLenis()?.start();
    };
    const open = () => {
      cancelAnimationFrame(raf);
      setIntro("open");
      finish();
      at_(900, () => setIntro("off"));
    };
    if (!opening) at_(0, () => setIntro("off"));
    else if (!mini) at_(0, open);
    else {
      getLenis()?.stop();
      // Each turn swaps the material half way round; the ground changes with it.
      at_(1500, () => mini.become("clay"));
      at_(2050, () => setStage(1));
      at_(2900, () => mini.become(lookRef.current));
      at_(3450, () => setStage(2));
      at_(4600, () => {
        mini.poke();
        open();
      });
      const start = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, (now - start) / 4600);
        if (count.current) count.current.textContent = `${Math.round(p * 100)}%`;
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      skip.current = () => {
        if (finished) return;
        timers.forEach(clearTimeout);
        mini.become(lookRef.current);
        open();
      };
    }
    const onSkipKey = () => skip.current();
    window.addEventListener("keydown", onSkipKey, { once: true });
    if (!mini) return () => timers.forEach(clearTimeout);
    miniRef.current = mini;
    const at = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top] as const;
    };
    // The sticker that trails the cursor over the head. It hangs on a loose spring and leans with its own speed.
    let holding = false;
    let shown = false;
    let frame = 0;
    const aim = { x: 0, y: 0 };
    const pos = { x: 0, y: 0, vx: 0, vy: 0 };
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const follow = () => {
      const el = tagRef.current;
      const cord = springRef.current;
      if (!el || !cord) return;
      // While pulling it keeps out of the way, further from the finger.
      const tx = aim.x + (holding ? 84 : 68);
      const ty = aim.y + (holding ? 72 : 60);
      pos.vx = (pos.vx + (tx - pos.x) * 0.08) * 0.72;
      pos.vy = (pos.vy + (ty - pos.y) * 0.08) * 0.72;
      pos.x = still ? tx : pos.x + pos.vx;
      pos.y = still ? ty : pos.y + pos.vy;
      el.style.translate = `${pos.x}px ${pos.y}px`;
      el.style.rotate = `${Math.max(-9, Math.min(9, pos.vx * 0.7))}deg`;
      // A coiled spring stretched from the head to the cursor.
      if (holding) {
        const [hx, hy] = mini.head();
        const dx = aim.x - hx;
        const dy = aim.y - hy;
        const len = Math.hypot(dx, dy) || 1;
        const wide = Math.max(5, 16 - len * 0.04);
        let d = `M${hx} ${hy}`;
        for (let i = 1; i < 18; i++) {
          const side = i % 2 ? wide : -wide;
          d += `L${hx + (dx * i) / 18 - (dy / len) * side} ${hy + (dy * i) / 18 + (dx / len) * side}`;
        }
        cord.setAttribute("d", `${d}L${aim.x} ${aim.y}`);
      } else cord.setAttribute("d", "");
      frame = shown || holding ? requestAnimationFrame(follow) : 0;
    };
    const tag = (e: PointerEvent) => {
      const el = tagRef.current;
      if (!el) return;
      const [x, y] = at(e);
      const show = e.pointerType === "mouse" && (holding || (mini.over(x, y) && !(e.target as HTMLElement).closest("a,button")));
      aim.x = x;
      aim.y = y;
      // It appears where the cursor is, without flying in from the corner.
      if (show && !shown) Object.assign(pos, { x, y, vx: 0, vy: 0 });
      shown = show;
      el.dataset.on = String(show);
      el.dataset.held = String(holding);
      stage.style.cursor = holding ? "grabbing" : show ? "grab" : "";
      if (!frame) frame = requestAnimationFrame(follow);
    };
    const move = (e: PointerEvent) => {
      mini.point(...at(e));
      tag(e);
    };
    const down = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("a,button")) return;
      mini.point(...at(e));
      // Only the figure itself can be poked or taken hold of.
      if (!mini.grab(...at(e))) return;
      mini.poke();
      holding = true;
      tag(e);
      picked.current = clock();
      pokes.current = [...pokes.current.filter((t) => clock() - t < 3000), clock()];
      if (pokes.current.length >= 3) {
        mini.dizzy();
        pokes.current = [];
        setLine("Okay okay, I'm dizzy!");
      } else setLine("Hey! That tickles.");
    };
    const up = (e: PointerEvent) => {
      holding = false;
      tag(e);
      if (mini.release()) change();
    };
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    const leave = () => {
      mini.leave();
      shown = false;
      if (tagRef.current) tagRef.current.dataset.on = "false";
    };
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerdown", down);
    stage.addEventListener("pointerleave", leave);
    stage.addEventListener("pointercancel", leave);
    return () => {
      cancelAnimationFrame(frame);
      mini.destroy();
      timers.forEach(clearTimeout);
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onSkipKey);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      miniRef.current = null;
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerdown", down);
      stage.removeEventListener("pointerleave", leave);
      stage.removeEventListener("pointercancel", leave);
    };
  }, []);

  const toWork = () => {
    const el = document.getElementById("work");
    if (!el) return;
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(el, { offset: -rem(64), duration: 1.4 });
    else el.scrollIntoView({ behavior: "smooth" });
  };

  const huge = "text-[clamp(4.25rem,min(14vw,24.5svh),15rem)] font-bold leading-[0.8] tracking-[-0.06em]";
  const band = [site.coverLine, "✳︎", "India © 2026", "✳︎", site.availability, "✳︎"];

  return (
    <section ref={stageRef} className="relative h-[100svh] min-h-[36rem] cursor-default touch-pan-y select-none overflow-hidden" aria-label="Introduction">
      {/* guide lines of the drawing board */}
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <span className="absolute inset-y-0 left-1/4 border-l border-dashed border-ink/20" />
        <span className="absolute inset-y-0 left-3/4 border-l border-dashed border-ink/20" />
        <span className="absolute inset-x-0 top-[26%] border-t border-dashed border-ink/20" />
        <span className="absolute inset-x-0 bottom-[24%] border-t border-dashed border-ink/20" />
      </div>

      <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 bg-cobalt py-4 text-white md:py-5">
        <Ticker items={band} />
      </div>
      {(card >= 0 || look === "ascii") && (
        <div key={`${card}-${look}`} aria-hidden className="pointer-events-none absolute left-1/2 top-[47%] -translate-x-1/2 -translate-y-1/2">
          <div className="burst-pop relative h-[min(44rem,82vh)] w-[min(44rem,82vh)] max-md:h-[21rem] max-md:w-[21rem]">
            <div className="burst-turn absolute inset-0" style={{ background: look === "ascii" ? "#0C0C0C" : CARDS[card].burst, clipPath: BURST }} />
            {card >= 0 && <span
              className="absolute right-[78%] top-[32%] -rotate-12 whitespace-nowrap border-2 border-[#0C0C0C] px-3 py-1.5 text-[clamp(1.75rem,3.6vw,3.25rem)] font-bold italic leading-none tracking-tight shadow-[5px_5px_0_#0C0C0C] max-md:right-[66%] max-md:top-[62%] max-md:text-[1.25rem]"
              style={{ color: CARDS[card].on, background: CARDS[card].burst }}
            >
              {CARDS[card].shout}
            </span>}
          </div>
          {card >= 0 && BITS.map((b, i) => (
            <span
              key={i}
              className="burst-bit absolute left-1/2 top-1/2 text-2xl"
              style={{ "--x": b.x, "--y": b.y, "--r": b.r, color: ["#1537E0", "#FFD84D", "#DA1F2C", "#0C0C0C"][(i + card) % 4] } as React.CSSProperties}
            >
              {b.shape}
            </span>
          ))}
        </div>
      )}
      <canvas ref={canvasRef} className={`pointer-events-none absolute inset-0 h-full w-full ${intro === "off" ? "" : "z-[71]"}`} aria-hidden />

      {intro !== "off" && (
        <div aria-hidden onPointerDown={() => skip.current()} className={`preloader fixed inset-0 z-[70] ${intro === "open" ? "pointer-events-none" : ""}`}>
          {/* the ground, with a star cut out of it at the end; the little one stands in front */}
          <svg className="absolute inset-0 h-full w-full">
            <defs>
              <mask id="pm-hole">
                <rect width="100%" height="100%" fill="#fff" />
                <svg x="50%" y="46%" overflow="visible">
                  <polygon points={STAR} fill="#000" className={intro === "open" ? "preloader-hole" : ""} style={{ scale: "0" }} />
                </svg>
              </mask>
            </defs>
            {/* each new colour spreads out from behind it over the last */}
            <g mask="url(#pm-hole)">
              <rect width="100%" height="100%" fill={STAGES[Math.max(0, stage - 1)].ground} />
              <circle key={stage} cx="50%" cy="46%" r="100%" fill={STAGES[stage].ground} className={stage ? "preloader-wash" : ""} />
            </g>
          </svg>
          <div className={`transition-[opacity,scale] duration-300 ${intro === "open" ? "scale-110 opacity-0" : ""}`} style={{ color: STAGES[stage].ink }}>
            {/* keyed by the stage, so each arrives afresh */}
            <div key={stage}>
              <div className="preloader-pop absolute left-1/2 top-[46%] h-[82vmin] w-[82vmin] -translate-x-1/2 -translate-y-1/2">
                <div className="sticker-turn absolute inset-0" style={{ background: STAGES[stage].star, clipPath: BURST }} />
              </div>
              {stage > 0 && (
                <>
                  {[0, 1].map((n) => (
                    <span key={n} className="preloader-ring absolute left-1/2 top-[46%] h-[60vmin] w-[60vmin] -translate-x-1/2 -translate-y-1/2 rounded-full border-[6px] border-current" style={{ animationDelay: `${n * 130}ms` }} />
                  ))}
                  {BITS.map((b, i) => (
                    <span key={i} className="burst-bit absolute left-1/2 top-[46%] text-5xl max-md:text-3xl" style={{ "--x": b.x, "--y": b.y, "--r": b.r, color: ["#FFFFFF", "#DA1F2C", "#0C0C0C", "#FFD84D"][(i + stage) % 4] } as React.CSSProperties}>
                      {b.shape}
                    </span>
                  ))}
                </>
              )}
              <p className="preloader-tag absolute bottom-[9%] left-1/2 -translate-x-1/2 -rotate-2 whitespace-nowrap border-2 border-[#0C0C0C] bg-white px-5 py-2.5 text-[1.0625rem] font-bold tracking-tight text-[#0C0C0C] shadow-[5px_5px_0_#0C0C0C] max-md:bottom-[11%] max-md:px-3 max-md:text-[0.875rem]">
                {STAGES[stage].line}
              </p>
            </div>
            <span ref={count} className="absolute bottom-5 right-6 text-[clamp(2rem,5vw,4rem)] font-bold leading-none tracking-tighter tabular-nums max-md:bottom-3 max-md:right-4">
              0%
            </span>
          </div>
        </div>
      )}

      <svg aria-hidden className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible">
        <path ref={springRef} fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" />
      </svg>
      {/* zero-sized anchor at the cursor's trail; the sticker is centred on it */}
      <div ref={tagRef} aria-hidden className="group pointer-events-none absolute left-0 top-0 z-20 h-0 w-0">
        <div className="absolute -left-14 -top-14 h-28 w-28 scale-0 transition-[scale] duration-500 ease-[cubic-bezier(0.2,1.2,0.4,1)] group-data-[on=true]:scale-100 group-data-[held=true]:scale-90">
          <svg viewBox="0 0 112 112" className="sticker-turn absolute inset-0 h-full w-full group-data-[held=true]:[animation-duration:1.4s]">
            <circle cx="56" cy="56" r="55" className="fill-ink" />
            <path id="pm-ring" d="M56 56m-43 0a43 43 0 1 1 86 0a43 43 0 1 1-86 0" fill="none" />
            <text className="fill-paper text-[11px] font-bold uppercase" letterSpacing="0.6">
              <textPath href="#pm-ring" textLength="268" className="group-data-[held=true]:hidden">
                Pull my head ✳︎ Pull my head ✳︎
              </textPath>
              <textPath href="#pm-ring" textLength="268" className="hidden group-data-[held=true]:inline">
                Let go now ✳︎ Let go now ✳︎ Let go now ✳︎
              </textPath>
            </text>
          </svg>
          <div className="absolute inset-[1.35rem] bg-butter transition-colors group-data-[held=true]:bg-vermilion" style={{ clipPath: BURST }} />
          <div className="absolute inset-0 flex flex-col items-center justify-center text-[#0C0C0C] group-data-[held=true]:text-white">
            <span className="text-xl font-bold leading-none">↻</span>
            <span className="text-[0.625rem] font-bold uppercase leading-tight">
              {LOOKS[(LOOKS.findIndex((l) => l.id === look) + 1) % LOOKS.length].name}
            </span>
          </div>
        </div>
      </div>
      <button type="button" onClick={change} className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-24 focus:z-20 focus:border focus:border-ink focus:bg-paper focus:px-3 focus:py-2">
        Change look, now {LOOKS.find((l) => l.id === look)?.name}
      </button>

      <h1 className="pointer-events-none" aria-label={site.name}>
        <span className={`absolute left-3 top-20 md:left-5 md:top-40 ${huge} max-md:left-5 max-md:top-[4.75rem] max-md:text-[12.6vw]`} aria-hidden>
          <span className="relative">
            {first}
            <span className="absolute -right-[0.2em] top-[0.3em] h-[0.13em] w-[0.13em] bg-vermilion" />
          </span>
        </span>
        <span className={`absolute bottom-20 right-3 md:bottom-6 md:right-5 ${huge} max-md:bottom-auto max-md:right-4 max-md:top-[4.75rem] max-md:text-[12.6vw]`} aria-hidden>
          {rest.join(" ")}
        </span>
      </h1>

      <div className="absolute bottom-6 left-4 flex flex-col items-start gap-3 md:left-6 max-md:left-auto max-md:right-4 max-md:items-end">
        <p className="sr-only">{site.coverLine}</p>
        <p className="flex items-center gap-2 text-[0.8125rem]">
          <span className="h-2 w-2 bg-vermilion" />
          {site.availability}
        </p>
        <Cta onClick={toWork} icon="↓" plain>See the work</Cta>
      </div>
      {/* what it is saying */}
      <p
        key={line}
        aria-live="polite"
        className="burst-pop pointer-events-none absolute left-[calc(50%+min(11rem,22vh))] top-[36%] w-56 border border-ink bg-paper px-4 py-3 text-[1.125rem] font-medium leading-snug shadow-[4px_4px_0_var(--ink)] max-md:left-3 max-md:top-[21%] max-md:w-40 max-md:px-2.5 max-md:py-2 max-md:text-[0.8125rem]"
      >
        <span className="sr-only">{line}</span>
        <span aria-hidden>{typed}</span>
        <span aria-hidden className="absolute -left-[7px] bottom-3 h-3 w-3 rotate-45 border-b border-l border-ink bg-paper max-md:-bottom-[7px] max-md:left-[70%] max-md:border-b max-md:border-l-0 max-md:border-r" />
      </p>

      {/* the four cards */}
      <div className="absolute left-1/2 top-[4.6rem] flex -translate-x-1/2 gap-2 max-md:bottom-[7.75rem] max-md:top-auto max-md:gap-1.5" role="group" aria-label="What can you do?">
        {CARDS.map((c, i) => (
          <button
            key={c.name}
            type="button"
            aria-pressed={card === i}
            onClick={() => pick(i)}
            className={`flex h-[4.25rem] w-28 flex-col justify-between border border-ink p-2 text-left text-[0.75rem] font-semibold uppercase leading-tight transition-all duration-500 ease-out hover:-translate-y-1 hover:rotate-0 max-md:h-16 max-md:w-[5.25rem] max-md:text-[0.625rem] ${c.tone} ${card === i ? "translate-y-1 rotate-0 scale-105 shadow-[4px_4px_0_var(--ink)]" : c.tilt}`}
          >
            <span className="opacity-60">0{i + 1}</span>
            {c.name}
          </button>
        ))}
      </div>
    </section>
  );
}
