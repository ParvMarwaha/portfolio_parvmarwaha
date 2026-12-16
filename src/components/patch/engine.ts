/**
 * The picture engine behind the Lab's patch: every box is one small fragment shader that paints into its own texture,
 * reading the textures of the boxes wired into it.
 */
export type Kind =
  | "noise" | "rings" | "blobs" | "word" | "camera"
  | "kaleido" | "twist" | "pixel" | "colour" | "trails" | "mix" | "warp"
  | "tunnel" | "glitch" | "edges" | "motion" | "flow" | "grow"
  | "points" | "ridges"
  | "out";

/** Who turns a box's knob: your hand, a slow wave, or the sound. */
export type Drive = "hand" | "wave" | "beat";

export type PatchNode = { id: string; kind: Kind; x: number; y: number; amount: number; drive?: Drive; text?: string; in: (string | null)[] };

export const INFO: Record<Kind, { name: string; inputs: number; knob?: string; start: number }> = {
  noise: { name: "Noise", inputs: 0, knob: "Scale", start: 0.4 },
  rings: { name: "Rings", inputs: 0, knob: "Count", start: 0.4 },
  word: { name: "Word", inputs: 0, start: 0 },
  camera: { name: "Camera", inputs: 0, start: 0 },
  kaleido: { name: "Kaleido", inputs: 1, knob: "Slices", start: 0.35 },
  twist: { name: "Twist", inputs: 1, knob: "Turn", start: 0.65 },
  pixel: { name: "Pixel", inputs: 1, knob: "Size", start: 0.35 },
  colour: { name: "Colour", inputs: 1, knob: "Shift", start: 0 },
  trails: { name: "Trails", inputs: 1, knob: "Length", start: 0.7 },
  blobs: { name: "Blobs", inputs: 0, knob: "Size", start: 0.5 },
  tunnel: { name: "Tunnel", inputs: 1, knob: "Spin", start: 0.62 },
  glitch: { name: "Glitch", inputs: 1, knob: "Damage", start: 0.45 },
  edges: { name: "Neon edges", inputs: 1, knob: "Glow", start: 0.5 },
  motion: { name: "Motion", inputs: 1, knob: "Memory", start: 0.6 },
  flow: { name: "Ink flow", inputs: 1, knob: "Current", start: 0.5 },
  grow: { name: "Grow", inputs: 1, knob: "Species", start: 0.45 },
  points: { name: "Points 3D", inputs: 1, knob: "Depth", start: 0.55 },
  ridges: { name: "Ridges 3D", inputs: 1, knob: "Height", start: 0.5 },
  mix: { name: "Mix", inputs: 2, knob: "Balance", start: 0.5 },
  warp: { name: "Warp", inputs: 2, knob: "Push", start: 0.4 },
  out: { name: "Screen", inputs: 1, start: 0 },
};

const HEAD = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 o;
uniform sampler2D uA, uB, uPrev;
uniform float uAmt, uTime, uAspect, uHasA, uHasB;
uniform vec2 uMouse;
vec4 A(vec2 p) { return texture(uA, p); }
vec4 B(vec2 p) { return texture(uB, p); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
vec2 centred() { return (uv - 0.5) * vec2(uAspect, 1.0); }
vec2 uncentred(vec2 p) { return p / vec2(uAspect, 1.0) + 0.5; }
// Outside the picture, fold back into it.
vec2 fold(vec2 p) { return 1.0 - abs(1.0 - mod(p, 2.0)); }
`;

const BODY: Record<Exclude<Kind, "word" | "camera" | "grow" | "points" | "ridges">, string> = {
  blobs: `
    vec2 p = centred();
    float f = 0.0;
    for (int i = 0; i < 6; i++) {
      float k = float(i);
      vec2 c = vec2(sin(uTime * (0.31 + k * 0.07) + k * 2.4) * uAspect * 0.36, cos(uTime * (0.43 + k * 0.05) + k * 1.7) * 0.34);
      f += (0.004 + uAmt * 0.018) / max(dot(p - c, p - c), 0.0006);
    }
    vec2 m = (uMouse - 0.5) * vec2(uAspect, 1.0);
    f += (0.008 + uAmt * 0.02) / max(dot(p - m, p - m), 0.0006);
    o = vec4(vec3(smoothstep(0.7, 1.5, f)), 1.0);`,
  tunnel: `
    vec2 p = centred();
    float a = (uAmt - 0.5) * 0.14;
    p = mat2(cos(a), sin(a), -sin(a), cos(a)) * p * 1.045;
    vec3 old = texture(uPrev, uncentred(p)).rgb * 0.95;
    vec3 now = A(uv).rgb;
    o = vec4(mix(old, now, smoothstep(0.35, 0.75, dot(now, vec3(0.333)))), 1.0);`,
  glitch: `
    float tick = floor(uTime * 9.0);
    float row = floor(uv.y * (6.0 + hash(vec2(tick, 3.0)) * 30.0));
    float hit = step(1.0 - uAmt * 0.6, hash(vec2(row, tick)));
    float shift = (hash(vec2(row + 9.0, tick)) - 0.5) * uAmt * 0.35 * hit;
    float split = 0.004 + uAmt * 0.02 + hit * 0.02;
    vec2 q = vec2(fract(uv.x + shift), uv.y);
    vec3 c = vec3(A(q + vec2(split, 0.0)).r, A(q).g, A(q - vec2(split, 0.0)).b);
    o = vec4(c * (0.88 + 0.12 * sin(uv.y * 900.0)), 1.0);`,
  edges: `
    vec2 e = vec2(0.0022 / uAspect, 0.0022);
    float l = dot(A(uv - vec2(e.x, 0.0)).rgb, vec3(0.333)), r = dot(A(uv + vec2(e.x, 0.0)).rgb, vec3(0.333));
    float d = dot(A(uv - vec2(0.0, e.y)).rgb, vec3(0.333)), u = dot(A(uv + vec2(0.0, e.y)).rgb, vec3(0.333));
    float g = length(vec2(r - l, u - d)) * (2.0 + uAmt * 10.0);
    vec3 hue = 0.55 + 0.45 * cos(6.2831 * (uv.x * 0.6 + uTime * 0.07) + vec3(0.0, 2.1, 4.2));
    vec3 halo = texture(uPrev, uv).rgb * 0.82;
    o = vec4(max(hue * min(g, 1.3), halo), 1.0);`,
  motion: `
    // Alpha keeps the last picture, so only what moved lights up.
    float now = dot(A(uv).rgb, vec3(0.299, 0.587, 0.114));
    vec4 old = texture(uPrev, uv);
    float v = max(smoothstep(0.02, 0.2, abs(now - old.a)), old.r * (0.6 + uAmt * 0.38));
    o = vec4(vec3(v), now);`,
  flow: `
    vec2 p = centred() * 3.0;
    float e = 0.05;
    float t = uTime * 0.12;
    vec2 curl = vec2(noise(p + vec2(0.0, e) + t) - noise(p - vec2(0.0, e) + t), noise(p - vec2(e, 0.0) + t) - noise(p + vec2(e, 0.0) + t)) / (2.0 * e);
    vec2 m = centred() - (uMouse - 0.5) * vec2(uAspect, 1.0);
    curl += vec2(-m.y, m.x) * 9.0 * exp(-dot(m, m) * 30.0);
    vec3 old = texture(uPrev, uv - curl * vec2(1.0 / uAspect, 1.0) * (0.001 + uAmt * 0.006)).rgb * 0.975;
    vec3 now = A(uv).rgb;
    o = vec4(mix(old, now, smoothstep(0.55, 0.95, dot(now, vec3(0.333))) * 0.22), 1.0);`,
  noise: `
    vec2 p = centred() * (1.5 + uAmt * 7.0) + (uMouse - 0.5);
    float v = 0.0, a = 0.55;
    for (int i = 0; i < 4; i++) { v += a * noise(p + uTime * 0.25 * float(i + 1) * vec2(0.6, 0.35)); p *= 2.03; a *= 0.5; }
    o = vec4(vec3(smoothstep(0.2, 0.85, v)), 1.0);`,
  rings: `
    float d = length(centred() - (uMouse - 0.5) * vec2(uAspect, 1.0) * 0.5);
    float v = smoothstep(-0.35, 0.35, sin(d * (12.0 + uAmt * 90.0) - uTime * 3.0));
    o = vec4(vec3(v), 1.0);`,
  kaleido: `
    vec2 p = centred();
    float slice = 3.14159265 / floor(2.0 + uAmt * 10.0);
    float a = atan(p.y, p.x) + uTime * 0.08;
    a = abs(mod(a, 2.0 * slice) - slice);
    o = A(fold(uncentred(vec2(cos(a), sin(a)) * length(p))));`,
  twist: `
    vec2 c = (uMouse - 0.5) * vec2(uAspect, 1.0);
    vec2 p = centred() - c;
    float a = (uAmt - 0.5) * 14.0 * exp(-length(p) * 2.2);
    p = mat2(cos(a), sin(a), -sin(a), cos(a)) * p;
    o = A(fold(uncentred(p + c)));`,
  pixel: `
    float n = mix(160.0, 12.0, uAmt);
    vec2 cells = vec2(n * uAspect, n);
    vec2 at = (floor(uv * cells) + 0.5) / cells;
    vec3 c = A(at).rgb;
    float dot_ = 1.0 - smoothstep(0.36, 0.5, length(fract(uv * cells) - 0.5));
    o = vec4(mix(vec3(0.05), c, dot_), 1.0);`,
  colour: `
    float v = dot(A(uv).rgb, vec3(0.299, 0.587, 0.114));
    float t = fract(v * 0.68 + uAmt);
    // The site's colours: ink, blue, red, yellow, paper.
    vec3 k[5] = vec3[](vec3(0.05), vec3(0.12, 0.21, 0.85), vec3(0.79, 0.21, 0.21), vec3(0.98, 0.85, 0.4), vec3(0.96, 0.95, 0.92));
    float s = t * 4.0;
    int i = int(min(floor(s), 3.0));
    o = vec4(mix(k[i], k[i + 1], smoothstep(0.3, 0.7, s - float(i))), 1.0);`,
  trails: `
    vec3 now = A(uv).rgb;
    vec3 old = texture(uPrev, 0.5 + (uv - 0.5) * 0.985).rgb;
    o = vec4(max(now, old * (0.8 + uAmt * 0.19) - 0.004), 1.0);`,
  mix: `
    vec3 a = A(uv).rgb, b = B(uv).rgb;
    vec3 both = abs(a - b);
    o = vec4(uHasB < 0.5 ? a : uHasA < 0.5 ? b : uAmt < 0.5 ? mix(a, both, uAmt * 2.0) : mix(both, b, uAmt * 2.0 - 1.0), 1.0);`,
  warp: `
    vec2 e = vec2(0.03, 0.0);
    vec2 push = vec2(B(uv + e.xy).r - B(uv - e.xy).r, B(uv + e.yx).r - B(uv - e.yx).r);
    o = A(fold(uv + (uHasB < 0.5 ? vec2(0.0) : push * uAmt * 0.45 + (B(uv).r - 0.5) * uAmt * 0.09)));`,
  out: `o = uHasA < 0.5 ? vec4(0.05, 0.05, 0.05, 1.0) : vec4(A(uv).rgb, 1.0);`,
};

// A box that draws its own picture elsewhere (words, the camera) just hands it on, keeping its shape.
const PICTURE = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 o;
uniform sampler2D uA;
uniform float uAspect, uImage, uMirror;
void main() {
  vec2 p = uv - 0.5;
  float r = uAspect / uImage;
  p *= r > 1.0 ? vec2(1.0, 1.0 / r) : vec2(r, 1.0);
  if (uMirror > 0.5) p.x = -p.x;
  o = vec4(texture(uA, p + 0.5).rgb, 1.0);
}`;

const COPY = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 o;
uniform sampler2D uA;
void main() { o = vec4(texture(uA, uv).rgb, 1.0); }`;

/** What your hand is doing to the finished picture. */
export type Touch = { x: number; y: number; age: number; hold: number; burst: number };

// The finished picture, bent by a press (a ring running out), a long press (a black hole) and a change of patch.
const PRESENT = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 o;
uniform sampler2D uA;
uniform float uAspect, uAge, uHold, uBurst, uTime;
uniform vec2 uMouse;
void main() {
  vec2 k = vec2(uAspect, 1.0);
  vec2 p = (uv - uMouse) * k;
  float d = length(p);
  vec2 dir = p / max(d, 0.0001);
  float front = d - uAge * 0.9;
  float ring = sin(front * 42.0) * exp(-abs(front) * 11.0) * exp(-uAge * 1.7);
  p += dir * ring * 0.06;
  float well = exp(-d * 5.0) * uHold;
  float a = well * 5.0 + uHold * exp(-d * 2.0) * sin(uTime * 2.0);
  p = mat2(cos(a), sin(a), -sin(a), cos(a)) * p * (1.0 + well * 1.4);
  vec2 q = p / k + uMouse;
  float split = abs(ring) * 0.018 + well * 0.012 + uBurst * 0.03;
  vec2 to = (q - 0.5);
  vec3 c = vec3(0.0);
  for (int i = 0; i < 6; i++) {
    vec2 s = 0.5 + to * (1.0 - uBurst * 0.05 * float(i));
    c += vec3(texture(uA, s + to * split).r, texture(uA, s).g, texture(uA, s - to * split).b);
  }
  c /= 6.0;
  c += vec3(0.5, 0.65, 1.0) * max(ring, 0.0) * 0.35;
  c *= 1.0 - uHold * (1.0 - smoothstep(0.015, 0.07, d));
  c += vec3(1.0, 0.75, 0.4) * uHold * exp(-abs(d - 0.075) * 60.0);
  o = vec4(c, 1.0);
}`;

// Gray-Scott: two chemicals that eat and feed each other. The picture coming in plants more of the second.
const REACT = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 o;
uniform sampler2D uA, uPrev;
uniform float uAmt, uAspect;
uniform vec2 uMouse, uPx;
void main() {
  vec2 c = texture(uPrev, uv).rg;
  vec2 lap = -c;
  lap += 0.2 * (texture(uPrev, uv + vec2(uPx.x, 0)).rg + texture(uPrev, uv - vec2(uPx.x, 0)).rg + texture(uPrev, uv + vec2(0, uPx.y)).rg + texture(uPrev, uv - vec2(0, uPx.y)).rg);
  lap += 0.05 * (texture(uPrev, uv + uPx).rg + texture(uPrev, uv - uPx).rg + texture(uPrev, uv + vec2(uPx.x, -uPx.y)).rg + texture(uPrev, uv + vec2(-uPx.x, uPx.y)).rg);
  float feed = mix(0.026, 0.058, uAmt), kill = mix(0.053, 0.063, uAmt);
  float eat = c.r * c.g * c.g;
  vec2 n = c + vec2(lap.r - eat + feed * (1.0 - c.r), 0.5 * lap.g + eat - (kill + feed) * c.g);
  float seed = smoothstep(0.6, 0.9, dot(texture(uA, uv).rgb, vec3(0.333)));
  seed = max(seed * 0.35, 1.0 - smoothstep(0.01, 0.025, length((uv - uMouse) * vec2(uAspect, 1.0))));
  if (fract(sin(dot(uv, vec2(12.9, 78.2))) * 43758.5) < seed * 0.06 || seed > 0.9) n.g = max(n.g, 0.5);
  o = vec4(clamp(n, 0.0, 1.0), 0.0, 1.0);
}`;
const GROWN = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 o;
uniform sampler2D uA;
void main() { o = vec4(vec3(smoothstep(0.08, 0.32, texture(uA, uv).g)), 1.0); }`;

// The 3D boxes: one dot (or one point of a line) for each spot of the picture, pushed towards you by its brightness.
const SPACE = `
uniform sampler2D uA;
uniform float uAmt, uTime, uAspect, uBeat, uHasA;
uniform vec2 uMouse;
out vec3 col;
vec4 place(vec3 p) {
  float yaw = (uMouse.x - 0.5) * 1.5 + sin(uTime * 0.23) * 0.3;
  float pitch = (uMouse.y - 0.5) * 0.9 - 0.45;
  p.xz = mat2(cos(yaw), sin(yaw), -sin(yaw), cos(yaw)) * p.xz;
  p.yz = mat2(cos(pitch), sin(pitch), -sin(pitch), cos(pitch)) * p.yz;
  return vec4(p.x * 2.5 / uAspect, p.y * 2.5, 0.0, 3.0 - p.z);
}`;
const POINTS = `#version 300 es
precision highp float;
uniform float uCols, uRows, uSize;
${SPACE}
void main() {
  vec2 g = vec2(mod(float(gl_VertexID), uCols), floor(float(gl_VertexID) / uCols)) / vec2(uCols - 1.0, uRows - 1.0);
  vec3 c = uHasA > 0.5 ? texture(uA, g).rgb : vec3(0.3);
  float l = dot(c, vec3(0.333));
  float wave = sin(g.x * 9.0 + uTime * 1.4) * cos(g.y * 7.0 - uTime) * 0.05 * (1.0 + uBeat * 3.0);
  vec4 q = place(vec3((g.x - 0.5) * uAspect, g.y - 0.5, (l - 0.3) * uAmt * 1.1 + wave));
  gl_Position = q;
  gl_PointSize = uSize * (0.6 + l * 1.4 + uBeat) * 3.0 / q.w;
  col = (c * 0.9 + vec3(0.04, 0.07, 0.2)) * (0.18 + l * 0.42);
}`;
const RIDGES = `#version 300 es
precision highp float;
uniform float uRow, uRows, uCols;
${SPACE}
void main() {
  vec2 g = vec2(float(gl_VertexID) / (uCols - 1.0), uRow / (uRows - 1.0));
  vec3 c = uHasA > 0.5 ? texture(uA, g).rgb : vec3(0.0);
  float l = dot(c, vec3(0.333));
  float edge = smoothstep(0.0, 0.15, g.x) * smoothstep(1.0, 0.85, g.x);
  gl_Position = place(vec3((g.x - 0.5) * uAspect, g.y - 0.5, l * uAmt * edge * (0.5 + uBeat * 0.4)));
  col = mix(vec3(0.35, 0.45, 1.0), vec3(1.0, 0.9, 0.55), smoothstep(0.0, 0.7, l)) * (0.85 + l * 0.9);
}`;
const GLOW = `#version 300 es
precision highp float;
in vec3 col;
out vec4 o;
void main() { o = vec4(col, 1.0); }`;

const VERT = `#version 300 es
out vec2 uv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

type Target = { tex: WebGLTexture; fb: WebGLFramebuffer };
type Slot = { a: Target; b: Target; state?: [Target, Target]; source?: WebGLTexture; key?: string };

export function createEngine(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false });
  if (!gl) return null;
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

  // Half-float textures keep soft trails and the growing patterns smooth.
  const float = !!gl.getExtension("EXT_color_buffer_float");

  const compile = (frag: string, vert: string = VERT) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error("Patch shader:", gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    const loc: Record<string, WebGLUniformLocation | null> = {};
    for (const n of ["uA", "uB", "uPrev", "uAmt", "uTime", "uAspect", "uHasA", "uHasB", "uMouse", "uImage", "uMirror", "uBeat", "uCols", "uRows", "uRow", "uSize", "uPx", "uAge", "uHold", "uBurst"]) loc[n] = gl.getUniformLocation(p, n);
    return { p, loc };
  };
  const programs = new Map<string, ReturnType<typeof compile>>();
  const program = (name: string) => {
    let made = programs.get(name);
    if (!made) {
      const own: Record<string, [string, string?]> = { present: [PRESENT], picture: [PICTURE], copy: [COPY], react: [REACT], grown: [GROWN], points: [GLOW, POINTS], ridges: [GLOW, RIDGES] };
      made = own[name] ? compile(...own[name]) : compile(`${HEAD}void main() {${BODY[name as keyof typeof BODY]}\n}`);
      programs.set(name, made);
    }
    return made;
  };

  const texture = () => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    return t;
  };
  const blank = texture();
  const slots = new Map<string, Slot>();
  let width = 2;
  let height = 2;

  const target = (w = width, h = height): Target => {
    const tex = texture();
    gl.texImage2D(gl.TEXTURE_2D, 0, float ? gl.RGBA16F : gl.RGBA, w, h, 0, gl.RGBA, float ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fb };
  };
  const drop = (s: Slot) => {
    for (const t of [s.a, s.b, ...(s.state ?? [])]) {
      gl.deleteTexture(t.tex);
      gl.deleteFramebuffer(t.fb);
    }
    if (s.source) gl.deleteTexture(s.source);
  };
  const slot = (id: string) => {
    let s = slots.get(id);
    if (!s) slots.set(id, (s = { a: target(), b: target() }));
    return s;
  };

  const paintWord = (text: string) => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 640;
    const g = c.getContext("2d")!;
    const family = getComputedStyle(document.body).fontFamily;
    g.fillStyle = "#000";
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = "#fff";
    g.textAlign = "center";
    g.textBaseline = "middle";
    const word = text || " ";
    g.font = `800 300px ${family}`;
    const size = Math.min(300, (300 * 940) / Math.max(1, g.measureText(word).width));
    g.font = `800 ${size}px ${family}`;
    g.fillText(word, c.width / 2, c.height / 2);
    return c;
  };

  const bind = (unit: number, tex: WebGLTexture) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
  };

  /** Puts a box's finished picture on the visible canvas. */
  const show = (id: string, touch?: Touch, time = 0) => {
    const s = slots.get(id);
    if (!s) return;
    const { p, loc } = program(touch ? "present" : "copy");
    gl.useProgram(p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    bind(0, s.a.tex);
    gl.uniform1i(loc.uA, 0);
    if (touch) {
      gl.uniform1f(loc.uAspect, width / height);
      gl.uniform2f(loc.uMouse, touch.x, touch.y);
      gl.uniform1f(loc.uAge, touch.age);
      gl.uniform1f(loc.uHold, touch.hold);
      gl.uniform1f(loc.uBurst, touch.burst);
      gl.uniform1f(loc.uTime, time);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  return {
    show,
    resize(w: number, h: number) {
      if (w === width && h === height) return;
      width = canvas.width = w;
      height = canvas.height = h;
      slots.forEach(drop);
      slots.clear();
    },
    /** Paints every box, each after the boxes that feed it. */
    render(nodes: PatchNode[], time: number, mouse: [number, number], video: HTMLVideoElement | null, beat: number) {
      const byId = new Map(nodes.map((n) => [n.id, n]));
      for (const [id, s] of slots) if (!byId.has(id)) {
        drop(s);
        slots.delete(id);
      }
      const done = new Set<string>();
      const paint = (n: PatchNode) => {
        if (done.has(n.id)) return;
        done.add(n.id);
        const inputs = n.in.map((id) => (id ? byId.get(id) : undefined));
        inputs.forEach((i) => i && paint(i));
        const s = slot(n.id);
        // The last picture becomes "previous", and the other texture is painted over.
        [s.a, s.b] = [s.b, s.a];
        const amount = Math.max(0, Math.min(1, n.drive === "wave" ? n.amount + 0.35 * Math.sin(time * 0.9 + n.id.length * 2) : n.drive === "beat" ? n.amount * 0.6 + beat * 0.6 : n.amount));
        const tex = (i: number) => (inputs[i] ? slots.get(inputs[i]!.id)!.a.tex : blank);

        if (n.kind === "grow") {
          // Worked on at half size, many small steps a frame.
          const w = Math.max(2, width >> 1);
          const h = Math.max(2, height >> 1);
          if (!s.state) {
            s.state = [target(w, h), target(w, h)];
            for (const t of s.state) {
              gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
              gl.clearColor(1, 0, 0, 1);
              gl.clear(gl.COLOR_BUFFER_BIT);
            }
          }
          const react = program("react");
          gl.useProgram(react.p);
          gl.viewport(0, 0, w, h);
          bind(0, tex(0));
          gl.uniform1i(react.loc.uA, 0);
          gl.uniform1i(react.loc.uPrev, 1);
          gl.uniform1f(react.loc.uAmt, amount);
          gl.uniform1f(react.loc.uAspect, width / height);
          gl.uniform2f(react.loc.uMouse, mouse[0], mouse[1]);
          gl.uniform2f(react.loc.uPx, 1 / w, 1 / h);
          for (let k = 0; k < 10; k++) {
            gl.bindFramebuffer(gl.FRAMEBUFFER, s.state[1].fb);
            bind(1, s.state[0].tex);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            s.state.reverse();
          }
          const grown = program("grown");
          gl.useProgram(grown.p);
          gl.bindFramebuffer(gl.FRAMEBUFFER, s.a.fb);
          gl.viewport(0, 0, width, height);
          bind(0, s.state[0].tex);
          gl.uniform1i(grown.loc.uA, 0);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          return;
        }

        const picture = n.kind === "word" || n.kind === "camera";
        const { p, loc } = program(picture ? "picture" : n.kind);
        gl.useProgram(p);
        gl.bindFramebuffer(gl.FRAMEBUFFER, s.a.fb);
        gl.viewport(0, 0, width, height);
        gl.activeTexture(gl.TEXTURE0);
        gl.uniform1f(loc.uAspect, width / height);
        if (n.kind === "points" || n.kind === "ridges") {
          gl.clearColor(0.02, 0.02, 0.035, 1);
          gl.clear(gl.COLOR_BUFFER_BIT);
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE);
          bind(0, tex(0));
          gl.uniform1i(loc.uA, 0);
          gl.uniform1f(loc.uAmt, amount);
          gl.uniform1f(loc.uTime, time);
          gl.uniform1f(loc.uBeat, beat);
          gl.uniform1f(loc.uHasA, inputs[0] ? 1 : 0);
          gl.uniform2f(loc.uMouse, mouse[0], mouse[1]);
          if (n.kind === "points") {
            const cols = 300;
            const rows = Math.max(2, Math.round((cols * height) / width));
            gl.uniform1f(loc.uCols, cols);
            gl.uniform1f(loc.uRows, rows);
            gl.uniform1f(loc.uSize, (width / cols) * 0.55);
            gl.drawArrays(gl.POINTS, 0, cols * rows);
          } else {
            const rows = 70;
            const cols = 320;
            gl.uniform1f(loc.uRows, rows);
            gl.uniform1f(loc.uCols, cols);
            for (let r = 0; r < rows; r++) {
              gl.uniform1f(loc.uRow, r);
              gl.drawArrays(gl.LINE_STRIP, 0, cols);
            }
          }
          gl.disable(gl.BLEND);
        } else if (picture) {
          s.source ??= texture();
          bind(0, s.source);
          let shape = 1.6;
          if (n.kind === "word") {
            const key = n.text ?? "";
            if (s.key !== key) {
              gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paintWord(key));
              s.key = key;
            }
          } else if (video && video.readyState >= 2 && video.videoWidth) {
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
            shape = video.videoWidth / video.videoHeight;
          }
          gl.uniform1i(loc.uA, 0);
          gl.uniform1f(loc.uImage, shape);
          gl.uniform1f(loc.uMirror, n.kind === "camera" ? 1 : 0);
        } else {
          bind(0, tex(0));
          bind(1, tex(1));
          bind(2, s.b.tex);
          gl.uniform1i(loc.uA, 0);
          gl.uniform1i(loc.uB, 1);
          gl.uniform1i(loc.uPrev, 2);
          gl.uniform1f(loc.uAmt, amount);
          gl.uniform1f(loc.uTime, time);
          gl.uniform1f(loc.uHasA, inputs[0] ? 1 : 0);
          gl.uniform1f(loc.uHasB, inputs[1] ? 1 : 0);
          gl.uniform2f(loc.uMouse, mouse[0], mouse[1]);
        }
        if (n.kind !== "points" && n.kind !== "ridges") gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      nodes.forEach(paint);
    },
    dispose() {
      slots.forEach(drop);
      slots.clear();
      programs.forEach(({ p }) => gl.deleteProgram(p));
      gl.deleteTexture(blank);
    },
  };
}
