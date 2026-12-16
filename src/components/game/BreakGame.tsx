"use client";

import Cta from "@/components/ui/Cta";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { projectHref, projects, linkTarget, getProject } from "@/content/projects";
import { duckMusic, gameSound, toggleAmbient, useAmbient } from "@/utils/ambient";
import { Game, LEVELS, setPalette, type GameState } from "./engine";
import { RewardCard, useRuns } from "./Reward";

const BEST_KEY = "pm-break-best";
// The board's width in game units is fixed; its height follows the shape of your screen (decided once, when the
// page opens), so the game fills a wide monitor or a tall phone instead of sitting in a small window.
const LAND_W = 960;
const PORT_W = 520;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const noop = () => () => {};
// The score line above the board, and the gap between it and the board.
const HUD_H = 68;
const HUD_GAP = 8;

const LINK = "text-[0.8125rem] font-medium text-ink underline decoration-ink/25 underline-offset-4 transition-colors hover:decoration-vermilion";
const CAPSULES = [
  ["W", "Wide", "bg-butter text-[#0C0C0C]"],
  ["x3", "More balls", "bg-vermilion text-white"],
  ["S", "Slow", "bg-cobalt text-white"],
  ["F", "Fireball", "bg-[#ff8a2b] text-[#0C0C0C]"],
  ["L", "Lasers", "bg-ink text-paper"],
  ["+1", "Life", "bg-vermilion text-white"],
];
const PROJECT_LIST = projects.map(({ slug, title }) => ({ slug, title }));

const toggleFullscreen = (el: HTMLElement | null) => {
  if (!el) return;
  if (document.fullscreenElement) void document.exitFullscreen();
  else void el.requestFullscreen?.();
};

const initial: GameState = { score: 0, best: 0, lives: 3, level: 1, levels: LEVELS.length, levelName: LEVELS[0].name, status: "ready", combo: 0, mult: 1, found: [], progress: 0 };

/**
 * Break the Grid, full screen: move the paddle (mouse, touch or arrow keys), click or press Space to launch,
 * F for the browser's own full screen.
 */
export default function BreakGame() {
  const shellRef = useRef<HTMLDivElement>(null);
  const regionRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const bestRef = useRef(0);

  const [state, setState] = useState<GameState>(initial);
  const [portrait, setPortrait] = useState(false);
  const soundOn = useAmbient();
  const [paused, setPaused] = useState(false);
  const [fs, setFs] = useState(false);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [lock, setLock] = useState<{ portrait: boolean; aspect: number } | null>(null);
  const { reward, watch, abandon } = useRuns();
  const [card, setCard] = useState(false);
  const canFullscreen = useSyncExternalStore(
    noop,
    () => document.fullscreenEnabled,
    () => false
  );

  // The board takes the shape of the play area the first time it is measured, and keeps it (so going full
  // screen later does not restart a game in progress).
  const boardH = box.h - (HUD_H + HUD_GAP);
  if (box.w > 0 && boardH > 0 && (!lock || lock.portrait !== portrait)) {
    setLock({ portrait, aspect: portrait ? clamp(box.w / boardH, 0.5, 0.8) : clamp(box.w / boardH, 1.3, 2.2) });
  }
  const dims = portrait
    ? { w: PORT_W, h: Math.round(PORT_W / (lock?.aspect ?? 0.667)) }
    : { w: LAND_W, h: Math.round(LAND_W / (lock?.aspect ?? 1.6)) };
  const scale = box.w > 0 && boardH > 0 ? Math.min(box.w / dims.w, boardH / dims.h) : 0;

  useEffect(() => {
    const el = regionRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const on = () => setFs(document.fullscreenElement === shellRef.current);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);

  // Orientation follows the viewport, so phones get a tall board.
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const set = () => setPortrait(mq.matches);
    set();
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);

  // The music steps back a little while you play, so the effects carry.
  useEffect(() => {
    duckMusic(0.5);
    return () => duckMusic(1);
  }, []);

  // The board wears the site's colours, and follows them when the theme is changed.
  useEffect(() => {
    const sync = () => {
      const cs = getComputedStyle(document.documentElement);
      const v = (name: string) => cs.getPropertyValue(name).trim();
      setPalette({ a: v("--cobalt"), b: v("--vermilion"), c: v("--spark"), d: v("--ink"), paper: v("--paper"), font: getComputedStyle(document.body).fontFamily });
    };
    sync();
    window.addEventListener("pm:theme", sync);
    const mode = new MutationObserver(sync);
    mode.observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode", "style"] });
    return () => {
      window.removeEventListener("pm:theme", sync);
      mode.disconnect();
    };
  }, []);

  // Build a fresh game whenever the orientation changes.
  useEffect(() => {
    let best = 0;
    try {
      best = Number(localStorage.getItem(BEST_KEY)) || 0;
    } catch {}
    bestRef.current = best;
    const game = new Game({
      w: dims.w,
      h: dims.h,
      best,
      projects: PROJECT_LIST,
      onState: (s) => {
        setState(s);
        watch(s);
        if (s.best > bestRef.current) {
          bestRef.current = s.best;
          try {
            localStorage.setItem(BEST_KEY, String(s.best));
          } catch {}
        }
      },
      onSound: gameSound,
    });
    gameRef.current = game;

    const canvas = canvasRef.current!;
    const stage = stageRef.current!;
    const ctx = canvas.getContext("2d")!;
    const fit = () => {
      const r = stage.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
      const s = (r.width / dims.w) * dpr;
      ctx.setTransform(s, 0, 0, s, 0, 0);
    };
    const ro = new ResizeObserver(fit);
    ro.observe(stage);
    fit();

    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      game.update(dt);
      game.draw(ctx);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const keys = { left: false, right: false };
    const onKey = (down: boolean) => (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key;
      if (k === "ArrowLeft" || k === "a" || k === "A") keys.left = down;
      else if (k === "ArrowRight" || k === "d" || k === "D") keys.right = down;
      else if (down && (k === " " || k === "Enter")) {
        e.preventDefault();
        game.launch();
      } else if (down && (k === "f" || k === "F")) toggleFullscreen(shellRef.current);
      else if (down && (k === "r" || k === "R")) {
        abandon();
        setCard(false);
        game.restart();
      }
      else if (down && (k === "p" || k === "P")) {
        game.paused = !game.paused;
        setPaused(game.paused);
      } else return;
      if (k.startsWith("Arrow")) e.preventDefault();
      game.setKeys(keys.left, keys.right);
    };
    const kd = onKey(true);
    const ku = onKey(false);
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);

    const onVis = () => {
      game.paused = document.hidden;
      setPaused(game.paused);
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
      document.removeEventListener("visibilitychange", onVis);
      gameRef.current = null;
    };
  }, [dims.w, dims.h, watch, abandon]);

  const toLogical = (clientX: number) => {
    const r = stageRef.current!.getBoundingClientRect();
    return ((clientX - r.left) / r.width) * dims.w;
  };

  const over = state.status === "won" || state.status === "lost";
  const fresh = state.status === "ready" && state.score === 0 && state.level === 1;
  const shape = scale
    ? { width: dims.w * scale, height: dims.h * scale }
    : { width: "100%", aspectRatio: `${dims.w} / ${dims.h}` };

  const slots = Math.max(3, state.lives);
  const found = state.found.map((slug) => getProject(slug)).filter((x) => x !== undefined);

  return (
    <div ref={shellRef} className="fixed inset-0 z-20 select-none overflow-hidden bg-paper text-ink">
      {/* The same ruled guides as the home page. */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <span className="absolute inset-y-0 left-1/4 border-l border-dashed border-ink/15" />
        <span className="absolute inset-y-0 right-1/4 border-l border-dashed border-ink/15" />
      </div>

      {/* The play area: the whole screen under the top bar, with one row of small buttons underneath */}
      <div
        ref={regionRef}
        className={`absolute inset-x-3 bottom-16 flex touch-none flex-col items-center justify-center md:inset-x-6 ${fs ? "top-2" : "top-[4.5rem]"}`}
        style={{ gap: HUD_GAP }}
        onPointerMove={(e) => gameRef.current?.setPointer(toLogical(e.clientX))}
        onPointerDown={(e) => {
          gameRef.current?.setPointer(toLogical(e.clientX));
          gameRef.current?.launch();
        }}
        data-cursor-label="Move"
      >
        {/* One ruled line, set like the site's headlines. */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-3 border-b border-ink pb-2" style={{ width: shape.width, height: HUD_H }}>
          <div>
            <p className="text-[0.75rem] text-mute">
              Level {state.level} of {state.levels}
            </p>
            <p className="text-[1.125rem] font-bold leading-tight tracking-tight md:text-[1.5rem]">{state.levelName}</p>
          </div>
          <div className="flex items-start gap-2">
            <p key={state.score} className="game-bump text-[2.75rem] font-bold leading-[0.85] tracking-[-0.06em] tabular-nums md:text-[3.75rem]">
              {state.score}
            </p>
            {state.mult > 1 && (
              <span key={state.mult} className="game-bump -rotate-6 bg-butter px-1.5 py-0.5 text-[0.875rem] font-bold leading-none text-[#0C0C0C]">
                x{state.mult}
              </span>
            )}
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <p className="flex gap-1.5" role="img" aria-label={`${state.lives} lives left`}>
              {Array.from({ length: slots }, (_, i) => (
                <span key={i} className={`h-3.5 w-3.5 transition-colors duration-500 ${i < state.lives ? "bg-vermilion" : "border border-ink/30"}`} />
              ))}
            </p>
            <p className="text-[0.75rem] text-mute">
              Best {state.best} · Work {state.found.length}/{projects.length}
            </p>
          </div>
          {/* The rule fills with red as the wall comes down. */}
          <div className="col-span-3 -mb-[0.6875rem] h-[0.1875rem]" role="progressbar" aria-label="Level cleared" aria-valuenow={Math.round(state.progress * 100)} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full bg-vermilion transition-[width] duration-300" style={{ width: `${state.progress * 100}%` }} />
          </div>
        </div>

        <div
          ref={stageRef}
          className="relative overflow-hidden"
          style={shape}
          role="application"
          aria-label="Break the Grid game. Move with the mouse, touch or arrow keys. Press Space to launch."
        >
          <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

          {fresh && !over && (
            <div className="pointer-events-none absolute inset-x-0 top-[62%] flex -translate-y-1/2 flex-col items-center gap-4 px-3 text-center">
              <h2 className="text-[3rem] font-bold leading-[0.85] tracking-[-0.06em] md:text-[6rem]">
                Break the grid<span aria-hidden className="ml-2 inline-block h-[0.16em] w-[0.16em] bg-vermilion" />
              </h2>
              <p className="text-[0.9375rem] text-mute">Crack the ★ bricks to uncover my work.</p>
              <span className="pointer-events-auto">
                <Cta onClick={() => gameRef.current?.launch()} icon="→">Play</Cta>
              </span>
              <ul className="mt-1 hidden flex-wrap justify-center gap-x-4 gap-y-2 sm:flex" aria-label="Capsules to catch">
                {CAPSULES.map(([k, v, c]) => (
                  <li key={k} className="flex items-center gap-1.5 text-[0.75rem] text-mute">
                    <span className={`inline-flex min-w-6 justify-center px-1 py-0.5 text-[0.625rem] font-bold ${c}`}>{k}</span>
                    {v}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {state.status === "ready" && !fresh && !over && (
            <div key={state.level} className="game-bump pointer-events-none absolute inset-x-0 top-[68%] flex -translate-y-1/2 flex-col items-center gap-2 px-3 text-center">
              <p className="text-[2.5rem] font-bold leading-none tracking-[-0.05em] md:text-[4rem]">{state.levelName}</p>
              <p className="text-[0.875rem] text-mute">
                <span className="hidden md:inline">Click or press Space to launch</span>
                <span className="md:hidden">Tap to launch</span>
              </p>
            </div>
          )}

          {state.status === "clear" && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <p className="game-bump -rotate-3 bg-butter px-5 py-2 text-[2rem] font-bold leading-none tracking-tight text-[#0C0C0C] md:text-[4rem]">Level cleared</p>
            </div>
          )}

          {paused && !over && (
            <button
              type="button"
              onClick={() => {
                if (gameRef.current) gameRef.current.paused = false;
                setPaused(false);
              }}
              className="absolute inset-0 flex items-center justify-center bg-paper/70"
            >
              <span className="bg-ink px-5 py-2.5 text-[0.8125rem] font-semibold text-paper">
                Paused · <span className="pointer-coarse:hidden">press P</span>
                <span className="hidden pointer-coarse:inline">tap to play</span>
              </span>
            </button>
          )}

          {over && (
            <div className="absolute inset-0 flex items-center justify-center overflow-y-auto bg-paper/95 p-6">
              <div className="game-bump max-w-md text-center">
                <p className="mb-3 text-[0.875rem] text-mute">
                  Score {state.score}
                  {state.score > 0 && state.score >= state.best ? <span className="ml-2 bg-butter px-2 py-0.5 text-[0.75rem] font-bold text-[#0C0C0C]">New best</span> : ` · Best ${state.best}`}
                </p>
                <p className="text-4xl font-extrabold leading-[1] tracking-[-0.04em] md:text-6xl">
                  {state.status === "won" ? (
                    <>
                      You broke <span className="bg-butter px-2 text-[#0C0C0C]">Hire me</span>
                    </>
                  ) : (
                    <>
                      Out of <span className="text-vermilion">lives</span>
                    </>
                  )}
                </p>
                <p className="mt-4 text-[0.9375rem] leading-snug text-mute">
                  {state.status === "won" ? "Fine. You can hire me anyway." : "Good run. You could still hire me."}
                </p>
                {state.status === "won" && reward && (
                  <div className="mt-6">
                    <Cta onClick={() => setCard(true)} icon="→">{`Claim your ${reward.gold ? "gold " : ""}card`}</Cta>
                  </div>
                )}
                {found.length > 0 && (
                  <div className="mt-6">
                    <p className="mb-2.5 text-[0.75rem] text-mute">Work you uncovered</p>
                    <div className="flex flex-wrap justify-center gap-2">
                      {found.map((pr) => (
                        <a
                          key={pr.slug}
                          href={projectHref(pr)}
                          {...linkTarget(pr)}
                          className={LINK}
                        >
                          {pr.title} ↗
                        </a>
                      ))}
                    </div>
                  </div>
                )}
                <div className="mt-7 flex flex-wrap items-center justify-center gap-5">
                  <Cta
                    onClick={() => {
                      abandon();
                      gameRef.current?.restart();
                    }}
                    icon="↻"
                    plain
                  >
                    {state.status === "won" ? "Play again" : "Try again"}
                  </Cta>
                  <Cta href="/contact">Hire me</Cta>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {card && reward && <RewardCard reward={reward} onClose={() => setCard(false)} />}

      {/* Small and out of the way */}
      <div className="absolute inset-x-0 bottom-0 flex h-16 items-center justify-between gap-3 px-4 md:px-6">
        <p className="hidden text-[0.75rem] text-mute md:block">← → move · Space launch · P pause · R restart · F full screen</p>
        <div className="ml-auto flex items-center gap-5">
          {reward && (
            <button type="button" onClick={() => setCard(true)} className={LINK}>
              ★ My card
            </button>
          )}
          <button type="button" onClick={toggleAmbient} data-sound-toggle aria-pressed={soundOn} className={LINK}>
            Sound {soundOn ? "on" : "off"}
          </button>
          {canFullscreen && (
            <button type="button" onClick={() => toggleFullscreen(shellRef.current)} aria-pressed={fs} className={LINK}>
              {fs ? "Exit full screen" : "Full screen"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
