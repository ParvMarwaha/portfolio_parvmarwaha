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
// The score bar above the board, and the gap between it and the board.
const HUD_H = 64;
const HUD_GAP = 12;

/** The game's boxes are the site's: square, ruled, flat. */
const BOX = "border border-on-deep/25 bg-on-deep/[0.04]";
const TAG = "inline-block w-fit border-2 border-[#0C0C0C] bg-butter px-3 py-1 text-[0.75rem] font-bold uppercase tracking-tight text-[#0C0C0C] shadow-[4px_4px_0_#000]";
const KEY = "inline-flex min-w-6 items-center justify-center border border-on-deep/35 px-1.5 py-0.5 text-[0.6875rem] font-semibold text-on-deep";
const CAPSULES = [["W", "Wide"], ["x3", "More balls"], ["S", "Slow"], ["F", "Fireball"], ["L", "Lasers"], ["+1", "Life"]];
const PROJECT_LIST = projects.map(({ slug, title }) => ({ slug, title }));

const toggleFullscreen = (el: HTMLElement | null) => {
  if (!el) return;
  if (document.fullscreenElement) void document.exitFullscreen();
  else void el.requestFullscreen?.();
};

const initial: GameState = { score: 0, best: 0, lives: 3, level: 1, levels: LEVELS.length, levelName: LEVELS[0].name, status: "ready", combo: 0, mult: 1, found: [] };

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
  const boardH = box.h - HUD_H - HUD_GAP;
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
      setPalette({ a: v("--cobalt"), b: v("--vermilion"), c: v("--spark"), d: v("--on-deep"), ink: v("--deep"), font: getComputedStyle(document.body).fontFamily });
    };
    sync();
    window.addEventListener("pm:theme", sync);
    return () => window.removeEventListener("pm:theme", sync);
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
    <div ref={shellRef} className="fixed inset-0 z-20 select-none overflow-hidden bg-deep text-on-deep">
      {/* The play area: the whole screen, apart from the top bar and a thin strip of controls underneath */}
      <div
        ref={regionRef}
        className={`absolute inset-x-3 bottom-14 flex touch-none flex-col items-center justify-center md:inset-x-5 ${fs ? "top-0" : "top-[4.5rem]"}`}
        style={{ gap: HUD_GAP }}
        onPointerMove={(e) => gameRef.current?.setPointer(toLogical(e.clientX))}
        onPointerDown={(e) => {
          gameRef.current?.setPointer(toLogical(e.clientX));
          gameRef.current?.launch();
        }}
        data-cursor-label="Move"
      >
        {/* Score bar, the same width as the board */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-stretch gap-2" style={{ width: shape.width, height: HUD_H }}>
          <div className="flex gap-2">
            <div className={`${BOX} flex min-w-[6.5rem] flex-col justify-center px-3`}>
              <p className="label opacity-55">Score</p>
              <p className="mt-1 text-2xl font-bold leading-none tracking-tight tabular-nums md:text-3xl">{String(state.score).padStart(4, "0")}</p>
            </div>
            <div className={`${BOX} hidden min-w-[6.5rem] flex-col justify-center px-3 sm:flex`}>
              <p className="label opacity-55">Best</p>
              <p className="mt-1 text-2xl font-bold leading-none tracking-tight tabular-nums opacity-60 md:text-3xl">{String(state.best).padStart(4, "0")}</p>
            </div>
          </div>
          <div className={`${BOX} flex min-w-[9rem] flex-col items-center justify-center gap-1.5 px-4 md:min-w-[15rem]`}>
            <p className="text-[0.9375rem] font-bold uppercase leading-none tracking-tight md:text-[1.125rem]">{state.levelName}</p>
            {/* one segment a level */}
            <p className="flex w-full max-w-[11rem] gap-1" aria-label={`Level ${state.level} of ${state.levels}`}>
              {Array.from({ length: state.levels }, (_, i) => (
                <span key={i} className={`h-1.5 flex-1 ${i < state.level - 1 ? "bg-on-deep" : i === state.level - 1 ? "bg-butter" : "bg-on-deep/20"}`} />
              ))}
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <div className={`${BOX} hidden min-w-[5.5rem] flex-col justify-center px-3 sm:flex`} title="Project bricks uncovered">
              <p className="label opacity-55">Work found</p>
              <p className="mt-1 text-2xl font-bold leading-none tracking-tight tabular-nums md:text-3xl">
                {state.found.length}<span className="text-on-deep/40">/{projects.length}</span>
              </p>
            </div>
            <div className={`${BOX} flex min-w-[5.5rem] flex-col justify-center gap-2 px-3`}>
              <p className="label opacity-55">Lives</p>
              <p className="flex gap-1.5" aria-label={`${state.lives} lives left`}>
                {Array.from({ length: slots }, (_, i) => (
                  <span key={i} className={`h-4 w-4 border ${i < state.lives ? "border-vermilion bg-vermilion" : "border-on-deep/35"}`} />
                ))}
              </p>
            </div>
          </div>
        </div>

        <div
          ref={stageRef}
          className="relative overflow-hidden border border-on-deep/25 bg-[color-mix(in_srgb,var(--on-deep)_5%,var(--deep))]"
          style={shape}
          role="application"
          aria-label="Break the Grid game. Move with the mouse, touch or arrow keys. Press Space to launch."
        >
          <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

          {fresh && !over && (
            <div className="pointer-events-none absolute inset-x-0 top-[61%] flex -translate-y-1/2 justify-center px-3">
              <div className="flex max-w-[34rem] flex-col items-center gap-3 border border-on-deep/25 bg-deep/95 px-5 py-4 text-center md:gap-4 md:px-9 md:py-6">
                <h2 className="text-[2rem] font-bold uppercase leading-none tracking-[-0.04em] md:text-[3.75rem]">
                  Break the <span className="inline-block -rotate-2 bg-butter px-2 text-[#0C0C0C]">grid</span>
                </h2>
                <p className="label opacity-80">
                  <span className="hidden md:inline">Move to aim · click or press Space to launch</span>
                  <span className="md:hidden">Drag to move · tap to launch</span>
                </p>
                <ul className="flex flex-wrap justify-center gap-x-4 gap-y-2" aria-label="Capsules to catch">
                  {CAPSULES.map(([k, v]) => (
                    <li key={k} className="flex items-center gap-1.5">
                      <span className={KEY}>{k}</span>
                      <span className="text-[0.75rem] text-on-deep/65">{v}</span>
                    </li>
                  ))}
                </ul>
                <p className="hidden text-[0.75rem] text-on-deep/55 md:block">Break the ★ bricks to uncover my work.</p>
                <p className={TAG}>{reward ? "Your winner's card is saved below" : `Clear all ${state.levels} levels first try for a gold card`}</p>
              </div>
            </div>
          )}

          {state.status === "ready" && !fresh && !over && (
            <div className="pointer-events-none absolute inset-x-0 top-[70%] flex -translate-y-1/2 justify-center px-3">
              <div className="flex flex-col items-center gap-3 border border-on-deep/25 bg-deep/95 px-7 py-4 text-center">
                <p className={TAG}>
                  Level {state.level} of {state.levels}
                </p>
                <p className="text-[1.75rem] font-bold uppercase leading-none tracking-[-0.035em] md:text-[2.75rem]">{state.levelName}</p>
                <p className="label opacity-70">
                  <span className="hidden md:inline">Click or press Space to launch</span>
                  <span className="md:hidden">Tap to launch</span>
                </p>
              </div>
            </div>
          )}

          {state.status === "clear" && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <p className="-rotate-3 border-4 border-[#0C0C0C] bg-butter px-6 py-3 text-[2rem] font-bold uppercase leading-none tracking-tight text-[#0C0C0C] shadow-[8px_8px_0_#000] md:text-[4rem]">
                Level cleared
              </p>
            </div>
          )}

          {paused && !over && (
            <button
              type="button"
              onClick={() => {
                if (gameRef.current) gameRef.current.paused = false;
                setPaused(false);
              }}
              className="absolute inset-0 flex items-center justify-center bg-deep/70"
            >
              <span className="label text-on-deep">
                Paused · <span className="pointer-coarse:hidden">press P</span>
                <span className="hidden pointer-coarse:inline">tap to play</span>
              </span>
            </button>
          )}

          {over && (
            <div className="absolute inset-0 flex items-center justify-center bg-deep/85 p-6 backdrop-blur-[2px]">
              <div className="max-w-md text-center text-on-deep">
                <p className="label mb-4 opacity-70">
                  Score {state.score} · Best {state.best}
                </p>
                <p className="text-4xl font-bold uppercase leading-[0.95] tracking-[-0.04em] md:text-6xl">
                  {state.status === "won" ? (
                    <>
                      You broke <span className="inline-block -rotate-2 bg-butter px-2 text-[#0C0C0C]">Hire me</span>
                    </>
                  ) : (
                    <>
                      Out of <span className="inline-block -rotate-2 bg-vermilion px-2 text-white">lives</span>
                    </>
                  )}
                </p>
                <p className="mt-4 text-[0.9375rem] leading-snug text-on-deep/75">
                  {state.status === "won" ? "Fine. You can hire me anyway." : "Good run. You could still hire me."}
                </p>
                {state.status === "won" && reward && (
                  <div className="mt-6">
                    <Cta onClick={() => setCard(true)} icon="→" dark>{`Claim your ${reward.gold ? "gold " : ""}card`}</Cta>
                  </div>
                )}
                {found.length > 0 && (
                  <div className="mt-6">
                    <p className="label mb-2.5 opacity-60">Work you uncovered</p>
                    <div className="flex flex-wrap justify-center gap-2">
                      {found.map((pr) => (
                        <a
                          key={pr.slug}
                          href={projectHref(pr)}
                          {...linkTarget(pr)}
                          className="border border-on-deep/35 px-3.5 py-1.5 text-[0.8125rem] font-medium transition-colors hover:bg-on-deep hover:text-deep"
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
                    dark
                  >
                    {state.status === "won" ? "Play again" : "Try again"}
                  </Cta>
                  <Cta href="/contact" dark>Hire me</Cta>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {card && reward && <RewardCard reward={reward} onClose={() => setCard(false)} />}

      {/* Controls strip */}
      <div className="label absolute inset-x-0 bottom-0 flex h-14 items-center justify-between gap-3 px-4 text-on-deep/60 md:px-6">
        <span className="hidden items-center gap-4 lg:flex">
          {[["← →", "Move"], ["Space", "Launch"], ["P", "Pause"], ["R", "Restart"], ["F", "Full screen"]].map(([k, v]) => (
            <span key={k} className="flex items-center gap-1.5">
              <span className={KEY}>{k}</span>
              {v}
            </span>
          ))}
        </span>
        <span className="ml-auto flex items-center gap-2">
          {reward && (
            <button type="button" onClick={() => setCard(true)} className="whitespace-nowrap border border-butter px-3 py-1.5 text-butter transition-colors hover:bg-butter hover:text-[#0C0C0C] md:px-4">
              ★ My card
            </button>
          )}
          <button
            type="button"
            onClick={toggleAmbient}
            data-sound-toggle
            aria-pressed={soundOn}
            className="whitespace-nowrap border border-on-deep/30 px-3 py-1.5 transition-colors hover:border-on-deep hover:text-on-deep md:px-4"
          >
            Sound {soundOn ? "on" : "off"}
          </button>
          {canFullscreen && (
            <button
              type="button"
              onClick={() => toggleFullscreen(shellRef.current)}
              aria-pressed={fs}
              className="whitespace-nowrap border border-on-deep/30 px-3 py-1.5 transition-colors hover:border-on-deep hover:text-on-deep md:px-4"
            >
              {fs ? "Exit full screen" : "Full screen"}
            </button>
          )}
        </span>
      </div>
    </div>
  );
}
