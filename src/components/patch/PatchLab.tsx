"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { createEngine, INFO, type Drive, type Kind, type PatchNode } from "./engine";
import { createMotion } from "./motion";

/**
 * The Lab's patch: wire boxes together and the whole screen becomes what comes out of the last one. Each box shows its
 * own picture, so you can follow what every step does.
 */

type Size = { w: number; h: number; small: boolean };
type Wire = { from: string; x: number; y: number; moved: boolean };

const card = (small: boolean) => (small ? { w: 160, thumb: 62 } : { w: 184, thumb: 104 });
const HEAD = 30;

const outPort = (n: PatchNode, small: boolean) => ({ x: n.x + card(small).w, y: n.y + HEAD + card(small).thumb / 2 });
const inPort = (n: PatchNode, i: number, small: boolean) => ({ x: n.x, y: n.y + HEAD + (card(small).thumb * (i + 1)) / (INFO[n.kind].inputs + 1) });
const curve = (a: { x: number; y: number }, b: { x: number; y: number }) => {
  const bend = Math.max(36, Math.abs(b.x - a.x) / 2);
  return `M${a.x} ${a.y} C${a.x + bend} ${a.y} ${b.x - bend} ${b.y} ${b.x} ${b.y}`;
};

// Where the boxes of a ready-made patch go: fractions of the room there is, so it fits any screen.
type Spec = [id: string, kind: Kind, col: number, row: number, from?: (string | null)[], extra?: Partial<PatchNode>];
export const PRESETS: { name: string; nodes: Spec[] }[] = [
  { name: "Point cloud", nodes: [["n", "noise", 0, 0.1, [], { amount: 0.2 }], ["k", "kaleido", 1, 0.1, ["n"], { drive: "wave" }], ["c", "colour", 2, 0.1, ["k"]], ["p", "points", 3, 0.1, ["c"]], ["out", "out", 4, 0.1, ["p"]]] },
  { name: "Living skin", nodes: [["w", "word", 0, 0.1, [], { text: "PARV" }], ["g", "grow", 1, 0.1, ["w"]], ["c", "colour", 2, 0.1, ["g"], { amount: 0.3, drive: "wave" }], ["out", "out", 3, 0.1, ["c"]]] },
  { name: "Terrain", nodes: [["b", "blobs", 0, 0.1], ["f", "flow", 1, 0.1, ["b"]], ["r", "ridges", 2, 0.1, ["f"], { amount: 0.6, drive: "beat" }], ["out", "out", 3, 0.1, ["r"]]] },
  { name: "Wormhole", nodes: [["r", "rings", 0, 0.1, [], { amount: 0.12 }], ["e", "edges", 1, 0.1, ["r"]], ["t", "tunnel", 2, 0.1, ["e"], { drive: "wave" }], ["g", "glitch", 3, 0.1, ["t"], { amount: 0.2, drive: "beat" }], ["out", "out", 4, 0.1, ["g"]]] },
  { name: "Portal", nodes: [["n", "noise", 0, 0.4], ["k", "kaleido", 1, 0.4, ["n"]], ["c", "colour", 2, 0.4, ["k"]], ["out", "out", 3, 0.4, ["c"]]] },
  {
    name: "Liquid word",
    nodes: [
      ["w", "word", 0, 0.1, [], { text: "PARV" }],
      ["n", "noise", 0, 0.8, [], { amount: 0.12 }],
      ["p", "warp", 1, 0.4, ["w", "n"], { amount: 0.25 }],
      ["c", "colour", 2, 0.4, ["p"], { amount: 0.25 }],
      ["out", "out", 3, 0.4, ["c"]],
    ],
  },
  { name: "Echo", nodes: [["r", "rings", 0, 0.4], ["t", "twist", 1, 0.4, ["r"]], ["e", "trails", 2, 0.4, ["t"]], ["c", "colour", 3, 0.4, ["e"], { amount: 0.12 }], ["out", "out", 4, 0.4, ["c"]]] },
  { name: "Mirror me", nodes: [["v", "camera", 0, 0.4], ["m", "motion", 1, 0.4, ["v"]], ["f", "flow", 2, 0.4, ["m"]], ["c", "colour", 3, 0.4, ["f"]], ["out", "out", 4, 0.4, ["c"]]] },
];

export function build(spec: Spec[], { w, h, small }: Size): PatchNode[] {
  const { w: cw, thumb } = card(small);
  const ch = HEAD + thumb + 36;
  const cols = Math.max(...spec.map((s) => s[2])) + 1;
  // Room under the title for the boxes, and above the toolbar.
  const top = small ? 140 : 176;
  const room = Math.max(0, h - top - ch - (small ? 170 : 200));
  return spec.map(([id, kind, col, row, from, extra], i) => {
    // A phone is too narrow for a row: two columns, one box under the next.
    const x = small ? 14 + (i % 2) * (w - cw - 28) : 28 + (col * (w - cw - 56)) / Math.max(1, cols - 1);
    const y = small ? top + i * Math.min(92, room / Math.max(1, spec.length - 1)) : top + row * room;
    const inputs = Array.from({ length: INFO[kind].inputs }, (_, k) => from?.[k] ?? null);
    return { id, kind, x: Math.round(x), y: Math.round(y), amount: INFO[kind].start, in: inputs, ...extra };
  });
}

const any = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

/** A random patch that is sure to draw something: a source or two, a few changes, then the screen. */
function surprise(): Spec[] {
  const source = (): Kind => any<Kind>(["noise", "rings", "blobs", "word"]);
  const spec: Spec[] = [["a", source(), 0, 0.1, [], { amount: Math.random() }]];
  let last = "a";
  let col = 1;
  const step = (kind: Kind, extra: (string | null)[] = []) => {
    const id = `s${col}`;
    spec.push([id, kind, col++, 0.1, [last, ...extra], { amount: 0.2 + Math.random() * 0.6, drive: any<Drive>(["hand", "wave", "beat"]) }]);
    last = id;
  };
  if (Math.random() < 0.5) {
    spec.push(["b", source(), 0, 0.85, [], { amount: Math.random() }]);
    step(any<Kind>(["warp", "mix"]), ["b"]);
  }
  step(any<Kind>(["kaleido", "twist", "tunnel", "flow", "grow", "edges"]));
  if (Math.random() < 0.6) step(any<Kind>(["glitch", "trails", "kaleido", "edges", "twist"]));
  if (Math.random() < 0.7) step("colour");
  if (Math.random() < 0.45) step(any<Kind>(["points", "ridges"]));
  spec.push(["out", "out", col, 0.1, [last]]);
  return spec;
}

// What sort of box it is, told by its colour.
const GROUPS: { name: string; colour: string; kinds: Kind[] }[] = [
  { name: "Make", colour: "#ffd866", kinds: ["noise", "rings", "blobs", "word", "camera"] },
  { name: "Change", colour: "#7c8cff", kinds: ["kaleido", "twist", "tunnel", "flow", "grow", "glitch", "edges", "trails", "motion", "pixel", "colour", "mix", "warp"] },
  { name: "3D", colour: "#ff7ac6", kinds: ["points", "ridges"] },
];
const colourOf = (kind: Kind) => GROUPS.find((g) => g.kinds.includes(kind))?.colour ?? "#ffffff";

// Small things to try, one at a time.
const TRIES = [
  { id: "scene", text: "Pick a scene below" },
  { id: "knob", text: "Drag a slider on any box" },
  { id: "add", text: "Add a block from the dock" },
  { id: "hold", text: "Press and hold the picture" },
  { id: "dive", text: "Double-click a box to dive inside" },
  { id: "camera", text: "Turn on your camera and wave at it" },
];

/** A small still of every scene, drawn one after another by a second, tiny engine. */
function useSceneShots(open: boolean) {
  const [shots, setShots] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!open) return;
    const view = document.createElement("canvas");
    const engine = createEngine(view);
    if (!engine) return;
    engine.resize(320, 200);
    let next = 0;
    let timer = 0;
    const draw = () => {
      const p = PRESETS[next++];
      if (!p) return;
      if (!p.nodes.some((n) => n[1] === "camera")) {
        const nodes = build(p.nodes, { w: 1200, h: 800, small: false }).map((n) => ({ ...n, id: `${p.name}-${n.id}`, in: n.in.map((v) => v && `${p.name}-${v}`) }));
        for (let i = 0; i < 50; i++) engine.render(nodes, i / 12, [0.62, 0.42], null, 0.2);
        engine.show(`${p.name}-out`);
        const url = view.toDataURL("image/jpeg", 0.75);
        setShots((all) => ({ ...all, [p.name]: url }));
      }
      timer = window.setTimeout(draw, 60);
    };
    timer = window.setTimeout(draw, 900);
    return () => {
      window.clearTimeout(timer);
      engine.dispose();
    };
  }, [open]);
  return shots;
}

/** True if `id` is, or is fed by, `target`: wiring the two the other way would make a loop. */
const feeds = (nodes: PatchNode[], id: string, target: string): boolean =>
  id === target || !!nodes.find((n) => n.id === id)?.in.some((i) => i && feeds(nodes, i, target));

export default function PatchLab() {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const thumbs = useRef(new Map<string, HTMLCanvasElement>());
  const video = useRef<HTMLVideoElement | null>(null);
  const mirror = useRef<HTMLCanvasElement>(null);
  const mouse = useRef<[number, number]>([0.5, 0.5]);
  const live = useRef<PatchNode[]>([]);

  const [size, setSize] = useState<Size | null>(null);
  const [nodes, setNodes] = useState<PatchNode[]>([]);
  const [wire, setWire] = useState<Wire | null>(null);
  const [clean, setClean] = useState(false);
  const [preset, setPreset] = useState(PRESETS[0].name);
  const [camera, setCamera] = useState<"off" | "on" | "no">("off");
  const [mic, setMic] = useState<"off" | "on" | "no">("off");
  const [recording, setRecording] = useState(false);
  const ears = useRef<{ context: AudioContext; analyser: AnalyserNode; data: Uint8Array<ArrayBuffer>; stream: MediaStream } | null>(null);
  const [failed, setFailed] = useState(false);
  const made = useRef(0);
  // Shut until the way in has finished, so the boxes can fly into place in front of you.
  const [open, setOpen] = useState(false);
  const [round, setRound] = useState(0);
  const [tab, setTab] = useState<"scenes" | "blocks" | "tools">("scenes");
  const [tried, setTried] = useState<string[]>([]);
  const did = useCallback((what: string) => setTried((all) => (all.includes(what) ? all : [...all, what])), []);
  const shots = useSceneShots(open);
  const [dive, setDive] = useState<string | null>(null);
  const diving = useRef<string | null>(null);
  const press = useRef({ x: 0.5, y: 0.5, at: -1e4, down: false, hold: 0, burst: 0 });

  useEffect(() => {
    diving.current = dive;
    press.current.burst = 1;
  }, [dive, round]);

  useEffect(() => {
    const go = () => {
      press.current.burst = 1;
      setOpen(true);
    };
    if (!(window as { __portal?: boolean }).__portal) {
      const id = window.setTimeout(go, 60);
      return () => window.clearTimeout(id);
    }
    window.addEventListener("pm:lab-open", go);
    return () => window.removeEventListener("pm:lab-open", go);
  }, []);

  useEffect(() => {
    live.current = nodes;
  }, [nodes]);

  useEffect(() => {
    const el = stage.current!;
    let first = true;
    const watch = new ResizeObserver(() => {
      const next = { w: el.clientWidth, h: el.clientHeight, small: el.clientWidth < 760 };
      setSize(next);
      if (first) setNodes(build(PRESETS[0].nodes, next));
      else {
        const c = card(next.small);
        setNodes((all) => all.map((n) => ({ ...n, x: Math.min(n.x, Math.max(0, next.w - c.w)), y: Math.min(n.y, Math.max(0, next.h - HEAD - c.thumb)) })));
      }
      first = false;
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  // The drawing loop.
  useEffect(() => {
    const view = canvas.current!;
    const engine = createEngine(view);
    if (!engine) {
      const id = requestAnimationFrame(() => setFailed(true));
      return () => cancelAnimationFrame(id);
    }
    let raf = 0;
    let frame = 0;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const see = createMotion();
    let waved = 0;
    let energy = 0;
    let goal: [number, number] | null = null;
    const loop = (ms: number) => {
      raf = requestAnimationFrame(loop);
      // Soft pictures do not need every pixel of a big screen.
      const scale = Math.min(1, 1100 / Math.max(view.clientWidth, view.clientHeight, 1));
      engine.resize(Math.max(2, Math.round(view.clientWidth * scale)), Math.max(2, Math.round(view.clientHeight * scale)));
      // The beat is the microphone if it is on, and a made-up one at 112 a minute if not.
      let beat = Math.pow(1 - ((ms / 1000) * (112 / 60) % 1), 4) * 0.8;
      const ear = ears.current;
      if (ear) {
        ear.analyser.getByteFrequencyData(ear.data);
        let sum = 0;
        for (let i = 0; i < 24; i++) sum += ear.data[i];
        beat = Math.min(1, Math.max(0, sum / (24 * 255) - 0.15) * 1.8);
      }
      // With the camera on, your hand is the pointer: the picture follows where you move, a quick wave sends a ring
      // through it, and without a mic the movement is the beat.
      const cam = video.current;
      if (cam) {
        if (frame % 2 === 0) {
          const m = see(cam);
          if (m) {
            energy += (m.energy - energy) * 0.5;
            const reach = (v: number) => Math.max(0, Math.min(1, (v - 0.5) * 1.5 + 0.5));
            goal = m.energy > 0.012 ? [reach(m.x), reach(m.y)] : null;
            if (goal && m.energy > 0.14 && ms - waved > 900) {
              waved = ms;
              Object.assign(press.current, { x: goal[0], y: goal[1], at: ms });
            }
          }
          const small = mirror.current?.getContext("2d");
          if (small && mirror.current) {
            const { width, height } = mirror.current;
            small.setTransform(-1, 0, 0, 1, width, 0);
            small.drawImage(cam, 0, 0, width, height);
            small.setTransform(1, 0, 0, 1, 0, 0);
            small.beginPath();
            small.arc(mouse.current[0] * width, (1 - mouse.current[1]) * height, 6 + energy * 40, 0, 7);
            small.strokeStyle = "#ffd866";
            small.lineWidth = 2;
            small.stroke();
          }
        }
        if (goal) mouse.current = [mouse.current[0] + (goal[0] - mouse.current[0]) * 0.12, mouse.current[1] + (goal[1] - mouse.current[1]) * 0.12];
        if (!ear) beat = Math.min(1, energy * 7);
      }
      engine.render(live.current, still ? 4 : ms / 1000, mouse.current, video.current, still ? 0 : beat);
      // The small previews are only refreshed every third frame.
      if (frame++ % 3 === 0)
        for (const [id, c] of thumbs.current) {
          engine.show(id);
          const g = c.getContext("2d")!;
          const k = Math.max(c.width / view.width, c.height / view.height);
          g.drawImage(view, (c.width - view.width * k) / 2, (c.height - view.height * k) / 2, view.width * k, view.height * k);
        }
      const h = press.current;
      h.hold += ((h.down && ms - h.at > 220 ? 1 : 0) - h.hold) * 0.09;
      h.burst *= 0.93;
      const target = diving.current && live.current.some((n) => n.id === diving.current) ? diving.current : "out";
      engine.show(target, { x: h.down || h.hold > 0.02 ? mouse.current[0] : h.x, y: h.down || h.hold > 0.02 ? mouse.current[1] : h.y, age: (ms - h.at) / 1000, hold: h.hold, burst: h.burst }, ms / 1000);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      engine.dispose();
    };
  }, []);

  const stopCamera = useCallback(() => {
    (video.current?.srcObject as MediaStream | null)?.getTracks().forEach((t) => t.stop());
    video.current = null;
    setCamera("off");
  }, []);
  useEffect(() => stopCamera, [stopCamera]);
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
      const v = document.createElement("video");
      v.muted = true;
      v.playsInline = true;
      v.srcObject = stream;
      await v.play();
      video.current = v;
      setCamera("on");
      did("camera");
    } catch {
      setCamera("no");
    }
  };

  const stopMic = useCallback(() => {
    ears.current?.stream.getTracks().forEach((t) => t.stop());
    ears.current?.context.close();
    ears.current = null;
    setMic("off");
  }, []);
  useEffect(() => stopMic, [stopMic]);

  const startMic = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const context = new AudioContext();
      const analyser = context.createAnalyser();
      analyser.fftSize = 256;
      context.createMediaStreamSource(stream).connect(analyser);
      ears.current = { context, analyser, data: new Uint8Array(analyser.frequencyBinCount), stream };
      setMic("on");
    } catch {
      setMic("no");
    }
  };

  // Six seconds of the screen, saved as a video.
  const record = () => {
    const view = canvas.current;
    if (!view || recording || typeof MediaRecorder === "undefined") return;
    const type = ["video/mp4", "video/webm;codecs=vp9", "video/webm"].find((t) => MediaRecorder.isTypeSupported(t));
    if (!type) return;
    const parts: Blob[] = [];
    const stream = view.captureStream(30);
    const tape = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 8_000_000 });
    tape.ondataavailable = (e) => parts.push(e.data);
    tape.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      setRecording(false);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob(parts, { type }));
      a.download = `my-patch.${type.startsWith("video/mp4") ? "mp4" : "webm"}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    tape.start();
    setRecording(true);
    setTimeout(() => tape.stop(), 6000);
  };

  const connect = (from: string, to: string, i: number) =>
    setNodes((all) => (feeds(all, from, to) ? all : all.map((n) => (n.id === to ? { ...n, in: n.in.map((v, k) => (k === i ? from : v)) } : n))));
  const cut = (to: string, i: number) => setNodes((all) => all.map((n) => (n.id === to ? { ...n, in: n.in.map((v, k) => (k === i ? null : v)) } : n)));
  const set = (id: string, patch: Partial<PatchNode>) => setNodes((all) => all.map((n) => (n.id === id ? { ...n, ...patch } : n)));

  // Taking a box out joins what fed it to what it fed.
  const remove = (id: string) =>
    setNodes((all) => {
      const gone = all.find((n) => n.id === id);
      return all.filter((n) => n.id !== id).map((n) => ({ ...n, in: n.in.map((v) => (v === id ? (gone?.in[0] ?? null) : v)) }));
    });

  const add = (kind: Kind) => {
    if (!size) return;
    did("add");
    const k = ++made.current;
    const id = `${kind}-${k}`;
    const c = card(size.small);
    const x = Math.round(size.w / 2 - c.w / 2 + ((k % 5) - 2) * (size.small ? 16 : 46));
    const y = Math.round((size.small ? size.h * 0.5 : size.h * 0.62) - c.thumb / 2 + ((k % 3) - 1) * 26);
    const inputs: (string | null)[] = Array(INFO[kind].inputs).fill(null);
    setNodes((all) => {
      const screen = all.find((n) => n.id === "out");
      // An effect drops straight into the line, just before the screen, so it shows at once.
      if (inputs.length && screen) inputs[0] = screen.in[0];
      const node: PatchNode = { id, kind, x, y, amount: INFO[kind].start, in: inputs, ...(kind === "word" ? { text: "HELLO" } : {}) };
      return [...all.map((n) => (n.id === "out" && inputs.length ? { ...n, in: [id] } : n)), node];
    });
  };

  const shuffle = () => {
    if (!size) return;
    setPreset("");
    did("scene");
    setDive(null);
    setRound((r) => r + 1);
    setNodes(build(surprise(), size).map((n) => ({ ...n, id: `${n.id}-r${made.current}`, in: n.in.map((v) => v && `${v}-r${made.current}`) })).map((n) => (n.kind === "out" ? { ...n, id: "out" } : n)));
    made.current++;
  };

  const load = (name: string) => {
    const p = PRESETS.find((q) => q.name === name);
    if (!p || !size) return;
    setPreset(name);
    did("scene");
    setDive(null);
    setRound((r) => r + 1);
    setNodes(build(p.nodes, size));
  };

  const point = (e: React.PointerEvent | PointerEvent) => {
    const r = stage.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const dragNode = (e: React.PointerEvent, n: PatchNode) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest("button")) return;
    e.preventDefault();
    const start = point(e);
    const c = card(size!.small);
    const move = (m: PointerEvent) => {
      const p = point(m);
      set(n.id, {
        x: Math.max(0, Math.min(size!.w - c.w, n.x + p.x - start.x)),
        y: Math.max(0, Math.min(size!.h - HEAD - c.thumb, n.y + p.y - start.y)),
      });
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

  // Drag from a right-hand dot to a left-hand one (or tap one, then the other).
  const pull = (e: React.PointerEvent, from: string) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const start = point(e);
    setWire({ from, ...start, moved: false });
    let moved = false;
    const move = (m: PointerEvent) => {
      const p = point(m);
      moved ||= Math.hypot(p.x - start.x, p.y - start.y) > 6;
      setWire({ from, ...p, moved });
    };
    const up = (m: PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      if (!moved) return;
      const port = document.elementFromPoint(m.clientX, m.clientY)?.closest<HTMLElement>("[data-in]");
      if (port) {
        const [to, i] = port.dataset.in!.split(":");
        connect(from, to, Number(i));
      }
      setWire(null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  const save = () =>
    canvas.current?.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "my-patch.png";
      a.click();
      URL.revokeObjectURL(a.href);
    });

  const squeeze = (e: React.PointerEvent) => {
    if (e.target !== canvas.current || e.button !== 0) return;
    const p = point(e);
    mouse.current = [p.x / (size?.w || 1), 1 - p.y / (size?.h || 1)];
    Object.assign(press.current, { x: mouse.current[0], y: mouse.current[1], at: e.timeStamp, down: true });
    const up = (u: PointerEvent) => {
      if (u.timeStamp - e.timeStamp > 500) did("hold");
      press.current.down = false;
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  const small = size?.small ?? false;
  const bare = clean || dive !== null;
  const compact = (size?.w ?? 0) < 1180;
  const c = card(small);
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const chip = "shrink-0 rounded-full border border-white/20 bg-[#101014]/85 px-5 py-2.5 text-[0.8125rem] font-medium text-white backdrop-blur transition-colors hover:border-white";

  const tools = (
    <>
      <button type="button" aria-pressed={mic === "on"} onClick={mic === "on" ? stopMic : startMic} className={`${chip} ${mic === "on" ? "!border-[#ffd866] !text-[#ffd866]" : ""}`}>
        {mic === "on" ? "Mic on" : mic === "no" ? "Mic blocked" : compact ? "Mic" : "Use my mic"}
      </button>
      <button type="button" aria-pressed={camera === "on"} onClick={camera === "on" ? stopCamera : startCamera} className={`${chip} ${camera === "on" ? "!border-[#ffd866] !text-[#ffd866]" : ""}`}>
        {camera === "on" ? "Camera on" : camera === "no" ? "Camera blocked" : compact ? "Camera" : "Use my camera"}
      </button>
      <button type="button" onClick={record} className={`${chip} ${recording ? "!border-[#ff5a4f] !text-[#ff5a4f]" : ""}`}>
        {recording ? "Recording…" : compact ? "Record" : "Record video"}
      </button>
      <button type="button" onClick={() => (dive !== null ? setDive(null) : setClean(!clean))} className={chip}>
        {bare ? "Show boxes" : "Full view"}
      </button>
      <button type="button" onClick={save} className="shrink-0 rounded-full bg-cobalt px-5 py-2.5 text-[0.8125rem] font-medium text-white">
        {compact ? "Save" : "Save picture"}
      </button>
    </>
  );

  return (
    <main className="h-[100svh]">
      <div
        ref={stage}
        className="relative h-full overflow-hidden bg-[#0C0C0C] select-none"
        onPointerDown={squeeze}
        onPointerMove={(e) => {
          const p = point(e);
          mouse.current = [p.x / (size?.w || 1), 1 - p.y / (size?.h || 1)];
        }}
      >
        <canvas ref={canvas} aria-label="What your patch is drawing" role="img" className="absolute inset-0 h-full w-full cursor-crosshair touch-none" />

        {/* Always here: the way back to the rest of the site. */}
        <nav aria-label="Site" className="absolute left-5 top-5 z-10 flex items-center gap-3 max-md:left-3 max-md:top-3 max-md:gap-2">
          <Link href="/" className="rounded-full bg-white px-5 py-2.5 text-[0.8125rem] font-semibold text-black max-md:px-4">
            ← Back to site
          </Link>
          <Link href="/lab/experiments" className={chip}>
            {small ? "Experiments" : "View more experiments"} →
          </Link>
          {dive !== null && (
            <button type="button" onClick={() => setDive(null)} className="rounded-full bg-[#ffd866] px-5 py-2.5 text-[0.8125rem] font-semibold text-black">
              Back to boxes
            </button>
          )}
        </nav>

        {!bare && open && (
          <>
            <div className="pointer-events-none absolute inset-x-5 top-[5.25rem] text-white max-md:inset-x-3 max-md:top-[4.25rem] [text-shadow:0_1px_8px_#000]">
              <h1 className="text-[1.25rem] font-medium tracking-tight">Make your own visual</h1>
              <p className="mt-1 flex items-center gap-2 text-[0.8125rem]" aria-live="polite">
                <span className="flex gap-1" aria-hidden>
                  {TRIES.map((t) => (
                    <span key={t.id} className={`h-1.5 w-4 rounded-full ${tried.includes(t.id) ? "bg-[#ffd866]" : "bg-white/30"}`} />
                  ))}
                </span>
                <span key={tried.length} className="lab-fly [--dx:-1rem] [--dy:0px]">
                  {TRIES.find((t) => !tried.includes(t.id))?.text ?? "You have tried it all. Now go wild."}
                </span>
              </p>
            </div>

            <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
              {size &&
                nodes.flatMap((n) =>
                  n.in.map((from, i) => {
                    const src = from ? byId.get(from) : undefined;
                    if (!src) return null;
                    const d = curve(outPort(src, small), inPort(n, i, small));
                    return (
                      <g key={`${round}:${n.id}:${i}:${from}`} className="group">
                        <path d={d} fill="none" stroke="#0C0C0C" strokeOpacity="0.55" strokeWidth="6" />
                        <path d={d} fill="none" stroke={colourOf(src.kind)} strokeWidth="2.5" pathLength={1} strokeDasharray="1" className="lab-draw group-hover:stroke-[#ff5a4f]" />
                        <path d={d} fill="none" stroke={colourOf(src.kind)} strokeWidth="6" strokeLinecap="round" pathLength={100} strokeDasharray="0.1 24.9" className="lab-current" />
                        <path d={d} fill="none" stroke="transparent" strokeWidth="18" className="pointer-events-auto cursor-pointer" onClick={() => cut(n.id, i)} />
                      </g>
                    );
                  })
                )}
              {wire && byId.get(wire.from) && wire.moved && (
                <path d={curve(outPort(byId.get(wire.from)!, small), wire)} fill="none" stroke="#fff" strokeWidth="2" strokeDasharray="6 5" />
              )}
            </svg>

            {nodes.map((n) => {
              const info = INFO[n.kind];
              return (
                <div key={`${round}:${n.id}`} role="group" aria-label={info.name} className="lab-fly absolute rounded-xl border border-white/15 bg-[#101014]/90 text-white shadow-[0_14px_40px_rgba(0,0,0,0.55)]" style={{ left: n.x, top: n.y, width: c.w, "--dx": `${(size?.w ?? 0) / 2 - n.x - c.w / 2}px`, "--dy": `${(size?.h ?? 0) / 2 - n.y - c.thumb / 2}px`, animationDelay: `${nodes.indexOf(n) * 90}ms` } as React.CSSProperties}>
                  <div onPointerDown={(e) => dragNode(e, n)} className="flex cursor-grab touch-none items-center justify-between px-3 text-[0.8125rem] font-medium active:cursor-grabbing" style={{ height: HEAD }}>
                    <span className="flex items-center gap-2">
                      <span aria-hidden className="h-2 w-2 rounded-full" style={{ background: colourOf(n.kind) }} />
                      {info.name}
                    </span>
                    {n.kind !== "out" && (
                      <button type="button" aria-label={`Remove ${info.name}`} onClick={() => remove(n.id)} className="-mr-1.5 px-1.5 text-white/50 hover:text-[#ff5a4f]">
                        ✕
                      </button>
                    )}
                  </div>
                  <div onPointerDown={(e) => dragNode(e, n)} onDoubleClick={() => {
                    did("dive");
                    setDive(n.id);
                  }} className="relative cursor-grab touch-none bg-black" style={{ height: c.thumb }}>
                    <canvas
                      aria-hidden
                      width={c.w}
                      height={c.thumb}
                      className="block h-full w-full"
                      ref={(el) => {
                        if (el) thumbs.current.set(n.id, el);
                        return () => void thumbs.current.delete(n.id);
                      }}
                    />
                    {n.kind === "camera" && camera !== "on" && (
                      <button type="button" onClick={startCamera} className="absolute inset-0 px-3 text-[0.75rem] font-medium text-white underline underline-offset-4">
                        {camera === "no" ? "Camera is not allowed. Try again" : "Turn camera on"}
                      </button>
                    )}
                  </div>
                  <div className="flex h-9 items-center gap-2 px-3 text-[0.6875rem] text-white/55">
                    {info.knob ? (
                      <>
                        {!small && <span className="w-12 shrink-0 truncate">{info.knob}</span>}
                        <input type="range" min="0" max="1" step="0.01" value={n.amount} aria-label={`${info.name} ${info.knob}`} onChange={(e) => {
                            did("knob");
                            set(n.id, { amount: Number(e.target.value) });
                          }} className="w-full min-w-0 accent-[#7c8cff]" />
                        <button
                          type="button"
                          title="Who turns this knob: your hand, a wave, or the beat"
                          aria-label={`${info.name}: knob turned by ${n.drive ?? "hand"}. Change`}
                          onClick={() => set(n.id, { drive: n.drive === "wave" ? "beat" : n.drive === "beat" ? "hand" : "wave" })}
                          className={`w-10 shrink-0 rounded-full border py-0.5 text-[0.625rem] font-medium ${n.drive && n.drive !== "hand" ? "border-[#ffd866] text-[#ffd866]" : "border-white/25"}`}
                        >
                          {n.drive === "wave" ? "Wave" : n.drive === "beat" ? "Beat" : "Hand"}
                        </button>
                      </>
                    ) : n.kind === "word" ? (
                      <input value={n.text ?? ""} maxLength={14} aria-label="Your word" onChange={(e) => set(n.id, { text: e.target.value.toUpperCase() })} className="w-full rounded-md border border-white/25 bg-transparent px-2 py-1 text-[0.8125rem] text-white select-text" />
                    ) : (
                      <span>{n.kind === "camera" ? "Stays on your device" : "Your final picture"}</span>
                    )}
                  </div>

                  {Array.from({ length: info.inputs }, (_, i) => (
                    <button
                      key={i}
                      type="button"
                      data-in={`${n.id}:${i}`}
                      aria-label={`${info.name} input ${i + 1}`}
                      onClick={() => {
                        if (wire) {
                          connect(wire.from, n.id, i);
                          setWire(null);
                        } else cut(n.id, i);
                      }}
                      className="absolute -left-3 flex h-6 w-6 -translate-y-1/2 touch-none items-center justify-center"
                      style={{ top: inPort(n, i, small).y - n.y }}
                    >
                      <span className={`h-3 w-3 rounded-full border-2 border-white ${wire ? "animate-pulse bg-[#ffd866]" : n.in[i] ? "bg-white" : "bg-[#101014]"}`} />
                    </button>
                  ))}
                  {n.kind !== "out" && (
                    <button
                      type="button"
                      aria-label={`${info.name} output`}
                      onPointerDown={(e) => pull(e, n.id)}
                      onClick={(e) => e.detail === 0 && setWire({ from: n.id, ...outPort(n, small), moved: false })}
                      className="absolute -right-3 flex h-6 w-6 -translate-y-1/2 cursor-crosshair touch-none items-center justify-center"
                      style={{ top: outPort(n, small).y - n.y }}
                    >
                      <span className={`h-3.5 w-3.5 rounded-full border-2 border-white ${wire?.from === n.id ? "bg-[#ff5a4f]" : "bg-[#7c8cff]"}`} />
                    </button>
                  )}
                </div>
              );
            })}
          </>
        )}

        {camera === "on" && (
          <figure className={`absolute z-10 overflow-hidden rounded-xl border border-white/25 bg-black ${small ? "right-3 top-3 w-32" : "bottom-[13rem] right-5 w-52"}`}>
            <canvas ref={mirror} width={208} height={156} aria-label="Your camera, mirrored" role="img" className="block w-full" />
            <figcaption className="px-2 py-1 text-[0.6875rem] text-white/70">{small ? "Wave to play" : "Move your hand. Stays on your device."}</figcaption>
          </figure>
        )}

        {/* Picture, sound and saving: top right, or in the dock on a phone. */}
        {!small && <div className="absolute right-5 top-5 z-10 flex max-w-[55%] flex-wrap justify-end gap-3">{tools}</div>}

        <div className="pointer-events-none absolute inset-x-5 bottom-5 z-10 flex justify-center max-md:inset-x-3 max-md:bottom-3">
          {bare ? (
            small && <div className="pointer-events-auto flex gap-1.5">{tools}</div>
          ) : (
            <div className="pointer-events-auto max-w-full rounded-2xl border border-white/15 bg-[#101014]/85 p-3.5 text-white backdrop-blur-md max-md:p-2.5">
              <div className="mb-3 flex items-center gap-2" role="tablist" aria-label="Dock">
                {(small ? (["scenes", "blocks", "tools"] as const) : (["scenes", "blocks"] as const)).map((t) => (
                  <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`rounded-full px-5 py-2 text-[0.8125rem] font-medium max-md:px-3.5 ${tab === t ? "bg-white text-black" : "text-white/70 hover:text-white"}`}>
                    {t === "scenes" ? "Scenes" : t === "blocks" ? "Add blocks" : "Tools"}
                  </button>
                ))}
              </div>

              <div className="flex h-[6.25rem] items-stretch gap-3 overflow-x-auto" data-lenis-prevent>
                {tab === "scenes" && (
                  <>
                    <button type="button" onClick={shuffle} className="flex w-28 shrink-0 flex-col items-center justify-center gap-1 rounded-xl bg-[#ffd866] text-[0.8125rem] font-semibold text-black transition-transform hover:-translate-y-0.5">
                      <span aria-hidden className="text-xl leading-none">✦</span>
                      Surprise me
                    </button>
                    {PRESETS.map((p) => (
                      <button
                        key={p.name}
                        type="button"
                        aria-pressed={preset === p.name}
                        onClick={() => load(p.name)}
                        className={`relative w-32 shrink-0 overflow-hidden rounded-xl border-2 bg-[#1b1b24] bg-cover bg-center transition-transform hover:-translate-y-0.5 ${preset === p.name ? "border-white" : "border-transparent"}`}
                        style={shots[p.name] ? { backgroundImage: `url(${shots[p.name]})` } : undefined}
                      >
                        {p.name === "Mirror me" && (
                          <span aria-hidden className="absolute inset-0 flex items-center justify-center pb-3 text-[0.6875rem] text-white/60">
                            ◉ Camera
                          </span>
                        )}
                        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent px-2 pb-1 pt-4 text-left text-[0.75rem] font-medium">{p.name}</span>
                      </button>
                    ))}
                  </>
                )}
                {tab === "blocks" &&
                  GROUPS.map((g) => (
                    <div key={g.name} role="group" aria-label={g.name} className="flex shrink-0 flex-col gap-1.5 border-l border-white/10 pl-4 first:border-0 first:pl-0">
                      <span className="text-[0.6875rem] font-medium" style={{ color: g.colour }}>
                        {g.name}
                      </span>
                      <div className="grid grid-flow-col grid-rows-2 gap-2">
                        {g.kinds.map((k) => (
                          <button key={k} type="button" onClick={() => add(k)} className="flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-white/8 px-3.5 py-2 text-[0.75rem] font-medium hover:bg-white/20">
                            <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ background: g.colour }} />
                            {INFO[k].name}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                {tab === "tools" && small && <div className="flex items-center gap-1.5">{tools}</div>}
              </div>
            </div>
          )}
        </div>

        {failed && <p className="absolute inset-0 flex items-center justify-center p-8 text-center text-white">This browser cannot draw the patch. The experiments still work.</p>}
      </div>
    </main>
  );
}
