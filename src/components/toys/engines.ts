/** Three little physical toys, each drawn on a plain 2D canvas. */
import type { ToyId } from "./list";

export type Pointer = { x: number; y: number; vx: number; vy: number; down: boolean; inside: boolean; clicked: boolean };
export type Options = { word: string; cut: boolean };
export type Toy = { resize(w: number, h: number): void; frame(g: CanvasRenderingContext2D, p: Pointer, o: Options, t: number): void };

const INK = "#08080c";
const COLOURS = ["#ffd866", "#ff5a4f", "#7c8cff", "#ff7ac6", "#5ee6b8"];

/* ---------------- Swarm ---------------- */
function swarm(): Toy {
  let w = 1;
  let h = 1;
  let word = "";
  type Grain = { x: number; y: number; vx: number; vy: number; tx: number; ty: number; c: number };
  let grains: Grain[] = [];

  const build = (text: string) => {
    word = text;
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    const g = c.getContext("2d", { willReadFrequently: true })!;
    const family = getComputedStyle(document.body).fontFamily;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `800 200px ${family}`;
    const size = Math.min(h * 0.55, (200 * w * 0.86) / Math.max(1, g.measureText(text || " ").width));
    g.font = `800 ${size}px ${family}`;
    g.fillText(text || " ", w / 2, h / 2);
    const data = g.getImageData(0, 0, c.width, c.height).data;
    const spots: [number, number][] = [];
    const gap = Math.max(3, Math.round(Math.sqrt((w * h) / 30000)));
    for (let y = 0; y < c.height; y += gap) for (let x = 0; x < c.width; x += gap) if (data[(y * c.width + x) * 4 + 3] > 128) spots.push([x, y]);
    grains = spots.map(([tx, ty], i) => {
      const old = grains[i];
      return { x: old?.x ?? Math.random() * w, y: old?.y ?? Math.random() * h, vx: 0, vy: 0, tx, ty, c: Math.min(COLOURS.length - 1, Math.floor((tx / w) * COLOURS.length)) };
    });
  };

  return {
    resize(nw, nh) {
      w = nw;
      h = nh;
      if (word) build(word);
    },
    frame(g, p, o) {
      if (o.word !== word) build(o.word);
      g.fillStyle = "rgba(8,8,12,0.38)";
      g.fillRect(0, 0, w, h);
      const reach = Math.max(50, Math.min(w, h) * 0.17);
      for (const k of grains) {
        const dx = k.x - p.x;
        const dy = k.y - p.y;
        const d = Math.hypot(dx, dy) || 1;
        if (p.inside && d < reach) {
          const push = (1 - d / reach) * (p.down ? 4 : 1.8);
          k.vx += (dx / d) * push + p.vx * 0.04;
          k.vy += (dy / d) * push + p.vy * 0.04;
        }
        if (p.clicked) {
          const blast = (26 * reach) / (d + reach);
          k.vx += (dx / d) * blast * Math.random();
          k.vy += (dy / d) * blast * Math.random();
        }
        k.vx = (k.vx + (k.tx - k.x) * 0.012) * 0.91;
        k.vy = (k.vy + (k.ty - k.y) * 0.012) * 0.91;
        k.x += k.vx;
        k.y += k.vy;
      }
      // One pass per colour keeps thousands of grains cheap.
      for (let c = 0; c < COLOURS.length; c++) {
        g.fillStyle = COLOURS[c];
        for (const k of grains) {
          if (k.c !== c) continue;
          const s = 2.2 + Math.min(3, Math.hypot(k.vx, k.vy) * 0.25);
          g.fillRect(k.x - s / 2, k.y - s / 2, s, s);
        }
      }
    },
  };
}

/* ---------------- Fabric ---------------- */
function fabric(): Toy {
  let w = 1;
  let h = 1;
  const COLS = 34;
  const ROWS = 22;
  type Dot = { x: number; y: number; px: number; py: number; pin: boolean };
  type Link = { a: number; b: number; rest: number; alive: boolean };
  let dots: Dot[] = [];
  let links: Link[] = [];
  let right: number[] = []; // index of the link to the right of each dot, or -1
  let down: number[] = [];
  let held = -1;

  const build = () => {
    const gap = Math.min((w * 0.78) / (COLS - 1), (h * 0.62) / (ROWS - 1));
    const x0 = (w - gap * (COLS - 1)) / 2;
    const y0 = h * 0.14;
    dots = [];
    links = [];
    right = [];
    down = [];
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        const x = x0 + c * gap;
        const y = y0 + r * gap;
        dots.push({ x, y, px: x, py: y, pin: r === 0 && (c % 3 === 0 || c === COLS - 1) });
      }
    for (let i = 0; i < dots.length; i++) {
      const c = i % COLS;
      right[i] = c < COLS - 1 ? links.push({ a: i, b: i + 1, rest: gap, alive: true }) - 1 : -1;
      down[i] = i + COLS < dots.length ? links.push({ a: i, b: i + COLS, rest: gap, alive: true }) - 1 : -1;
    }
    held = -1;
  };

  const near = (x: number, y: number, within: number) => {
    let best = -1;
    let d = within;
    for (let i = 0; i < dots.length; i++) {
      const n = Math.hypot(dots[i].x - x, dots[i].y - y);
      if (n < d) {
        d = n;
        best = i;
      }
    }
    return best;
  };

  return {
    resize(nw, nh) {
      w = nw;
      h = nh;
      build();
    },
    frame(g, p, o, t) {
      if (!p.down) held = -1;
      else if (!o.cut && held < 0) held = near(p.x, p.y, 40);
      const cutting = o.cut && p.down;
      const wind = Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.3) * 0.025;
      for (const d of dots) {
        if (d.pin) continue;
        const vx = (d.x - d.px) * 0.985;
        const vy = (d.y - d.py) * 0.985;
        d.px = d.x;
        d.py = d.y;
        d.x += vx + wind;
        d.y += vy + 0.32;
        if (d.y > h - 6) d.y = h - 6;
      }
      if (held >= 0) {
        dots[held].x = p.x;
        dots[held].y = p.y;
      }
      for (let k = 0; k < 5; k++)
        for (const l of links) {
          if (!l.alive) continue;
          const a = dots[l.a];
          const b = dots[l.b];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d = Math.hypot(dx, dy) || 0.001;
          if (d > l.rest * 4.5 || (cutting && Math.hypot((a.x + b.x) / 2 - p.x, (a.y + b.y) / 2 - p.y) < 14)) {
            l.alive = false;
            continue;
          }
          const s = ((d - l.rest) / d) * 0.5;
          if (!a.pin) {
            a.x += dx * s;
            a.y += dy * s;
          }
          if (!b.pin) {
            b.x -= dx * s;
            b.y -= dy * s;
          }
        }
      g.fillStyle = INK;
      g.fillRect(0, 0, w, h);
      for (let r = 0; r < ROWS - 1; r++)
        for (let c = 0; c < COLS - 1; c++) {
          const i = r * COLS + c;
          if (!links[right[i]].alive || !links[down[i]].alive || !links[down[i + 1]].alive || !links[right[i + COLS]].alive) continue;
          const A = dots[i];
          const B = dots[i + 1];
          const C = dots[i + COLS + 1];
          const D = dots[i + COLS];
          // Folds catch the light: a squeezed patch is darker than a flat one.
          const rest = links[right[i]].rest;
          const light = Math.max(0.35, Math.min(1.15, Math.hypot(B.x - A.x, B.y - A.y) / rest));
          g.globalAlpha = Math.min(1, light);
          g.fillStyle = COLOURS[(Math.floor(c / 4) + Math.floor(r / 4)) % COLOURS.length];
          g.beginPath();
          g.moveTo(A.x, A.y);
          g.lineTo(B.x, B.y);
          g.lineTo(C.x, C.y);
          g.lineTo(D.x, D.y);
          g.closePath();
          g.fill();
        }
      g.globalAlpha = 1;
      g.strokeStyle = "rgba(255,255,255,0.28)";
      g.lineWidth = 0.6;
      g.beginPath();
      for (const l of links) {
        if (!l.alive) continue;
        g.moveTo(dots[l.a].x, dots[l.a].y);
        g.lineTo(dots[l.b].x, dots[l.b].y);
      }
      g.stroke();
      g.fillStyle = "#fff";
      for (const d of dots) if (d.pin) g.fillRect(d.x - 2.5, d.y - 2.5, 5, 5);
    },
  };
}

/* ---------------- Jelly ---------------- */
function jelly(): Toy {
  let w = 1;
  let h = 1;
  const N = 20;
  type Dot = { x: number; y: number; px: number; py: number };
  type Blob = { dots: Dot[]; r: number; colour: string; area: number; cx: number; cy: number };
  let blobs: Blob[] = [];
  let held: { blob: Blob; i: number } | null = null;
  let made = 0;

  // On a full screen the floor sits above the row of buttons.
  const floor = () => (h > 520 ? h - 66 : h - 4);

  const add = (x: number, y: number) => {
    const r = Math.min(w, h) * (0.07 + Math.random() * 0.06);
    const dots = Array.from({ length: N }, (_, i) => {
      const a = (i / N) * Math.PI * 2;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      return { x: px, y: py, px, py };
    });
    blobs.push({ dots, r, colour: COLOURS[made++ % COLOURS.length], area: Math.PI * r * r, cx: x, cy: y });
    if (blobs.length > 9) blobs.shift();
  };

  const centre = (b: Blob) => {
    b.cx = b.dots.reduce((s, d) => s + d.x, 0) / N;
    b.cy = b.dots.reduce((s, d) => s + d.y, 0) / N;
  };

  return {
    resize(nw, nh) {
      w = nw;
      h = nh;
      blobs = [];
      held = null;
      for (let i = 0; i < 5; i++) add(w * (0.18 + i * 0.16), h * (0.25 + (i % 2) * 0.25));
    },
    frame(g, p) {
      if (!p.down) held = null;
      else if (!held) {
        for (const blob of blobs) {
          if (Math.hypot(blob.cx - p.x, blob.cy - p.y) > blob.r * 1.25) continue;
          let i = 0;
          blob.dots.forEach((d, k) => {
            if (Math.hypot(d.x - p.x, d.y - p.y) < Math.hypot(blob.dots[i].x - p.x, blob.dots[i].y - p.y)) i = k;
          });
          held = { blob, i };
          break;
        }
        if (!held && p.clicked) add(p.x, p.y);
      }
      for (const b of blobs)
        for (const d of b.dots) {
          const vx = (d.x - d.px) * 0.99;
          const vy = (d.y - d.py) * 0.99;
          d.px = d.x;
          d.py = d.y;
          d.x += vx;
          d.y += vy + 0.28;
        }
      for (let k = 0; k < 4; k++) {
        for (const b of blobs) {
          // Skin: neighbours keep their distance. Belly: the blob keeps its area.
          const side = (2 * Math.PI * b.r) / N;
          let area = 0;
          for (let i = 0; i < N; i++) {
            const a = b.dots[i];
            const c = b.dots[(i + 1) % N];
            const dx = c.x - a.x;
            const dy = c.y - a.y;
            const d = Math.hypot(dx, dy) || 0.001;
            const s = ((d - side) / d) * 0.35;
            a.x += dx * s;
            a.y += dy * s;
            c.x -= dx * s;
            c.y -= dy * s;
            area += a.x * c.y - c.x * a.y;
          }
          const lack = ((b.area - area / 2) / (2 * Math.PI * b.r)) * 0.45;
          for (let i = 0; i < N; i++) {
            const before = b.dots[(i + N - 1) % N];
            const after = b.dots[(i + 1) % N];
            const nx = after.y - before.y;
            const ny = before.x - after.x;
            const n = Math.hypot(nx, ny) || 1;
            b.dots[i].x += (nx / n) * lack;
            b.dots[i].y += (ny / n) * lack;
          }
          centre(b);
        }
        // Blobs shove one another and stay in the box.
        for (const b of blobs)
          for (const d of b.dots) {
            for (const other of blobs) {
              if (other === b) continue;
              const dx = d.x - other.cx;
              const dy = d.y - other.cy;
              const n = Math.hypot(dx, dy) || 1;
              const min = other.r * 0.98;
              if (n >= min) continue;
              d.x += (dx / n) * (min - n) * 0.5;
              d.y += (dy / n) * (min - n) * 0.5;
            }
            if (d.x < 4) d.x = 4;
            if (d.x > w - 4) d.x = w - 4;
            if (d.y < 4) d.y = 4;
            if (d.y > floor()) {
              d.y = floor();
              d.px += (d.x - d.px) * 0.3;
            }
          }
        if (held) {
          const d = held.blob.dots[held.i];
          d.x = p.x;
          d.y = p.y;
        }
      }
      g.fillStyle = INK;
      g.fillRect(0, 0, w, h);
      for (const b of blobs) {
        const mid = (i: number) => {
          const a = b.dots[i % N];
          const c = b.dots[(i + 1) % N];
          return [(a.x + c.x) / 2, (a.y + c.y) / 2] as const;
        };
        g.beginPath();
        g.moveTo(...mid(N - 1));
        for (let i = 0; i < N; i++) g.quadraticCurveTo(b.dots[i].x, b.dots[i].y, ...mid(i));
        g.fillStyle = b.colour;
        g.fill();
        // A pair of eyes that watch the pointer.
        const look = Math.atan2(p.y - b.cy, p.x - b.cx);
        for (const s of [-1, 1]) {
          const x = b.cx + s * b.r * 0.3;
          const y = b.cy - b.r * 0.1;
          g.fillStyle = "#fff";
          g.beginPath();
          g.arc(x, y, b.r * 0.2, 0, 7);
          g.fill();
          g.fillStyle = INK;
          g.beginPath();
          g.arc(x + Math.cos(look) * b.r * 0.08, y + Math.sin(look) * b.r * 0.08, b.r * 0.1, 0, 7);
          g.fill();
        }
      }
    },
  };
}

export const createToy = (id: ToyId): Toy => (id === "swarm" ? swarm() : id === "fabric" ? fabric() : jelly());
