/**
 * A small toy Parv, ray-marched in a fragment shader: curls, clear-framed glasses, moustache and stubble, a blue
 * fleece, the patterned scarf, a watch and a red thread. The head follows the pointer, the mouth moves while it talks, and one hand holds
 * whatever it is talking about.
 */
const VERT = `#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uCentre;
uniform float uUnit, uTime, uLid, uTalk, uProp, uPop, uWave;
uniform mat3 uHead, uBody;
uniform vec2 uBob;
uniform float uShades, uBeret, uDizzy, uSquash, uChrome;
uniform vec2 uCell; // canvas pixels covered by one rendered pixel
uniform vec2 uHandLag;
float gNoFrame = 0.0;
out vec4 o;

#define SKIN 1.0
#define HAIR 2.0
#define FRAME 3.0
#define FLEECE 4.0
#define SCARF 5.0
#define PROP 6.0
#define SHADES 7.0
#define BERET 8.0
#define WATCH 9.0
#define THREAD 10.0

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
float ball(vec3 p, vec3 c, float r) { return length(p - c) - r; }
float ellipsoid(vec3 p, vec3 r) {
  float a = length(p / r);
  float b = length(p / (r * r));
  return a * (a - 1.0) / b;
}
float capsule(vec3 p, vec3 a, vec3 b, float r) {
  vec3 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)) - r;
}
float box(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}
float rect2(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
/* 1 in the ASCII version, where fine lines have to be drawn heavier to survive. */
float bold() { return step(1.5, uChrome); }
void take(inout vec2 best, float d, float id) { if (d < best.x) best = vec2(d, id); }

/* The head in its own space: centre of the skull at the origin. */
vec3 headSpace(vec3 p) {
  vec3 pivot = vec3(0.0, -0.22, 0.0);
  return uHead * (p - vec3(uBob, 0.0) - pivot) + pivot - vec3(0.0, 0.38, 0.0);
}

/* A head of ringlets: space is cut into small cells, and each holds one little coil, tipped its own way. */
float coilsAt(vec3 q) {
  const float S = 0.125;
  vec3 i = floor(q / S - 0.5);
  float best = 1.0;
  for (int n = 0; n < 8; n++) {
    vec3 c = i + vec3(n & 1, (n >> 1) & 1, (n >> 2) & 1);
    vec3 h = fract(c * vec3(0.1031, 0.103, 0.0973));
    h += dot(h, h.yxz + 33.33);
    h = fract((h.xxy + h.yxx) * h.zyx);
    vec3 p = q - (c + 0.5 + (h - 0.5) * 0.5) * S;
    // An open curl, a C rather than a ring, lying half turned on the head.
    vec3 out1 = normalize(q - vec3(0.0, 0.2, -0.05));
    vec3 axis = normalize(out1 * 0.7 + (h.zxy - 0.5) * 1.7);
    vec3 u = normalize(cross(axis, h.yzx - 0.5));
    vec3 v = cross(axis, u);
    vec3 l = vec3(abs(dot(p, u)), dot(p, v), dot(p, axis));
    float k = -0.6 * l.x > 0.8 * l.y ? dot(l.xy, vec2(0.8, -0.6)) : length(l.xy);
    best = smin(best, sqrt(max(dot(l, l) + 0.0036 - 0.12 * k, 0.0)) - 0.033, 0.014);
  }
  return best;
}

float hairAt(vec3 q) {
  float bound = length(q - vec3(0.0, 0.25, -0.05)) - 0.92;
  if (bound > 0.1) return bound;
  vec3 m = vec3(abs(q.x), q.y, q.z);
  float d = ellipsoid(q - vec3(0.0, 0.3, -0.09), vec3(0.55, 0.42, 0.52));
  // Sides stop at the top of the ears.
  d = smin(d, ball(m, vec3(0.47, 0.25, -0.05), 0.17), 0.07);
  d = smin(d, ball(m, vec3(0.53, 0.09, -0.09), 0.14), 0.06);
  d = smin(d, ball(m, vec3(0.52, -0.1, -0.12), 0.11), 0.06);
  // The mop: high and heavy, a little higher to the left.
  d = smin(d, ball(m, vec3(0.38, 0.49, 0.1), 0.21), 0.06);
  d = smin(d, ball(q, vec3(-0.27, 0.6, 0.14), 0.22), 0.07);
  d = smin(d, ball(q, vec3(0.04, 0.66, 0.13), 0.23), 0.07);
  d = smin(d, ball(q, vec3(0.3, 0.59, 0.05), 0.2), 0.07);
  d = smin(d, ball(q, vec3(0.0, 0.54, -0.2), 0.3), 0.08);
  d = smin(d, ball(q, vec3(-0.45, 0.47, 0.02), 0.17), 0.06);
  // The fringe: low on the left, lifted off the forehead on the right.
  d = smin(d, ball(q, vec3(-0.33, 0.43, 0.38), 0.14), 0.04);
  d = smin(d, ball(q, vec3(-0.14, 0.5, 0.42), 0.13), 0.04);
  d = smin(d, ball(q, vec3(0.08, 0.57, 0.4), 0.12), 0.04);
  d = smin(d, ball(q, vec3(0.29, 0.51, 0.36), 0.12), 0.04);
  // Keep the face clear.
  d = max(d, -ellipsoid(q - vec3(0.02, -0.07, 0.5), vec3(0.45, 0.48, 0.44)));
  // Curls spilling over the hairline.
  d = smin(d, ball(q, vec3(-0.22, 0.39, 0.45), 0.075), 0.035);
  d = smin(d, ball(q, vec3(0.02, 0.47, 0.44), 0.07), 0.035);
  d = smin(d, ball(q, vec3(0.37, 0.38, 0.37), 0.085), 0.035);
  // The curl that hangs over the left brow.
  vec3 c = q - vec3(-0.19, 0.29, 0.475);
  float curl = length(vec2(length(c.xy) - 0.05, c.z)) - 0.019;
  curl = max(curl, min(c.x, c.y));
  curl = min(curl, capsule(q, vec3(-0.17, 0.41, 0.45), vec3(-0.24, 0.3, 0.475), 0.024));
  // Further off than the ringlets can reach, the smooth shape is enough.
  if (d > 0.068) return min((d - 0.05) * 0.72, curl);
  // A soft core, and the coils standing just proud of it.
  float hair = smin(d + 0.028, max(coilsAt(q), d - 0.048), 0.026);
  return min(hair * 0.72, curl);
}

/* The black pair that drops in for the code card. */
float shadesAt(vec3 q) {
  vec3 m = vec3(abs(q.x), q.y - (1.0 - uShades) * 1.3, q.z);
  float z = m.z - (0.548 - m.x * m.x * 0.22);
  float lens = rect2(m.xy - vec2(0.262, 0.02), vec2(0.205, 0.11), 0.035);
  lens = min(lens, rect2(m.xy - vec2(0.0, 0.085), vec2(0.07, 0.02), 0.01));
  vec2 w = vec2(lens, abs(z) - 0.014);
  return length(max(w, 0.0)) + min(max(w.x, w.y), 0.0) - 0.006;
}
float beretAt(vec3 q) {
  // A red cap, pushed back on the curls.
  vec3 c = q - vec3(0.02, 0.7 + (1.0 - uBeret) * 1.1, 0.04);
  c.yz = mat2(0.97, 0.24, -0.24, 0.97) * c.yz;
  float dome = max(ellipsoid(c, vec3(0.45, 0.32, 0.45)), -c.y);
  float brim = max(ellipsoid(c - vec3(0.0, 0.015, 0.4), vec3(0.34, 0.036, 0.3)), 0.2 - c.z);
  return min(min(dome, brim), ball(c, vec3(0.0, 0.32, 0.0), 0.035));
}

float framesAt(vec3 q) {
  vec3 m = vec3(abs(q.x), q.y, q.z);
  // Rims curve a little with the face.
  float z = m.z - (0.53 - m.x * m.x * 0.22);
  float rim = abs(rect2(m.xy - vec2(0.262, 0.0), vec2(0.195, 0.148), 0.06)) - 0.0125 - 0.012 * bold();
  float d = length(max(vec2(rim, abs(z) - 0.014), 0.0)) + min(max(rim, abs(z) - 0.014), 0.0) - 0.004;
  d = min(d, capsule(m, vec3(0.0, 0.065, 0.54), vec3(0.058, 0.055, 0.532), 0.013));
  d = min(d, capsule(m, vec3(0.45, 0.08, 0.475), vec3(0.53, 0.07, 0.22), 0.016));
  d = min(d, capsule(m, vec3(0.53, 0.07, 0.22), vec3(0.56, 0.02, 0.0), 0.016));
  return d;
}

float propAt(vec3 p) {
  vec3 c = p - vec3(0.86, -0.42, 0.3) - vec3(uHandLag, 0.0);
  float s = 0.001 + uPop;
  c /= s;
  float d;
  if (uProp < 0.5) d = box(c - vec3(0.0, 0.1, 0.0), vec3(0.14, 0.25, 0.035), 0.035);
  else if (uProp < 1.5) {
    vec2 q = c.xy - vec2(0.0, 0.14);
    float a = atan(q.x, q.y);
    float r = length(q);
    float seg = 6.28318 / 5.0;
    a = abs(mod(a + seg * 0.5, seg) - seg * 0.5);
    vec2 k = r * vec2(cos(a), sin(a));
    vec2 tip = vec2(0.27, 0.0), dent = 0.13 * vec2(cos(seg * 0.5), sin(seg * 0.5));
    vec2 e = dent - tip, w = k - tip;
    float d2 = length(w - e * clamp(dot(w, e) / dot(e, e), 0.0, 1.0)) * sign(e.x * w.y - e.y * w.x);
    d2 = -d2;
    d = length(max(vec2(d2, abs(c.z) - 0.03), 0.0)) + min(max(d2, abs(c.z) - 0.03), 0.0) - 0.022;
  } else if (uProp < 2.5) {
    vec2 q = c.xy - vec2(0.0, 0.12);
    vec2 w = vec2(length(q) - 0.22, abs(c.z) - 0.03);
    d = min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - 0.02;
  } else d = box(c - vec3(0.0, 0.1, 0.0), vec3(0.27, 0.19, 0.035), 0.04);
  return d * s;
}

/* Where the raised hand and the free hand are. */
vec3 handUp() { return vec3(0.82, -0.52, 0.28) + vec3(uHandLag, 0.0); }
vec3 handFree() { return vec3(-0.84 - 0.04 * uWave, -0.74 + 0.5 * uWave, 0.2) + vec3(-uHandLag.x, uHandLag.y, 0.0); }

vec2 map(vec3 world) {
  vec3 p = uBody * world;
  float tall = 1.0 + uSquash;
  float fat = 1.0 - uSquash * 0.5;
  p = vec3(p.x / fat, (p.y + 1.18) / tall - 1.18, p.z / fat);
  vec2 best = vec2(9.0, 0.0);

  // Nothing below the neck (trunk, scarf, hands) reaches above y = 0.05, so high up it is not worked out at all.
  float skin = p.y - 0.05;
  if (p.y < 0.35) {
    // Fleece: a rounded trunk, shoulders, arms and a stand-up collar.
    float trunk = ellipsoid(p - vec3(0.0, -0.92, 0.0), vec3(0.6, 0.55, 0.42));
    trunk = max(trunk, -(p.y + 1.18));
    vec3 m = vec3(abs(p.x), p.y, p.z);
    trunk = smin(trunk, ball(m, vec3(0.36, -0.66, 0.0), 0.22), 0.14);
    trunk = smin(trunk, capsule(p, vec3(0.46, -0.66, 0.02), vec3(0.68, -0.82, 0.14), 0.135), 0.08);
    trunk = smin(trunk, capsule(p, vec3(0.68, -0.82, 0.14), handUp() + vec3(0.0, -0.08, 0.0), 0.115), 0.05);
    vec3 free = handFree();
    vec3 elbow = vec3(-0.72, -0.86 + 0.14 * uWave, 0.1);
    trunk = smin(trunk, capsule(p, vec3(-0.46, -0.66, 0.02), elbow, 0.135), 0.08);
    trunk = smin(trunk, capsule(p, elbow, mix(elbow, free, 0.82), 0.115), 0.05);
    vec2 ring = vec2(length(p.xz) - 0.3, p.y + 0.46);
    trunk = smin(trunk, length(ring) - 0.06, 0.04);
    take(best, trunk, FLEECE);

    // Scarf: a loop round the neck and two ends down the front.
    float loop_ = length(vec2(length(p.xz * vec2(1.0, 1.08)) - 0.34, p.y + 0.42 + 0.07 * p.z)) - 0.085;
    vec3 s = vec3(abs(p.x) - 0.2 - (-0.5 - p.y) * 0.06, p.y + 0.82, p.z - 0.42 + (p.y + 0.82) * (p.y + 0.82) * 0.5);
    float ends = box(s, vec3(0.095, 0.36, 0.028), 0.028);
    take(best, smin(loop_, ends, 0.05), SCARF);

    vec3 along = normalize(free - elbow);
    vec3 wrist = mix(elbow, free, 0.7);
    float arm = capsule(p, elbow, free, 0.132);
    take(best, max(arm, abs(dot(p - wrist, along)) - 0.042), WATCH);
    take(best, max(arm, abs(dot(p - mix(elbow, free, 0.55), along)) - 0.014), THREAD);

    // Skin: neck, hands, head.
    skin = capsule(p, vec3(0.0, -0.45, 0.0), vec3(uBob * 0.8, 0.0) + vec3(0.0, -0.1, 0.0), 0.27);
    skin = min(skin, ball(p, handUp(), 0.135));
    skin = min(skin, ball(p, free, 0.14));
  } else take(best, skin, FLEECE);
  vec3 q = headSpace(p);
  float headBound = length(q) - 1.05;
  if (headBound < 0.1) {
    vec3 hm = vec3(abs(q.x), q.y, q.z);
    float head = ellipsoid(q - vec3(0.0, 0.02, 0.0), vec3(0.5, 0.5, 0.48));
    head = smin(head, ellipsoid(q - vec3(0.0, -0.33, 0.06), vec3(0.505, 0.43, 0.43)), 0.16); // broad jaw
    head = smin(head, ball(hm, vec3(0.21, -0.23, 0.165), 0.33), 0.18); // full cheeks
    head = smin(head, ball(q, vec3(0.0, -0.56, 0.2), 0.2), 0.16); // soft round chin
    head = smin(head, ellipsoid(q - vec3(0.0, -0.155, 0.49), vec3(0.11, 0.082, 0.085)), 0.045); // broad nose
    head = smin(head, ball(hm, vec3(0.096, -0.178, 0.478), 0.056), 0.035);
    head = smin(head, ellipsoid(hm - vec3(0.52, -0.02, 0.0), vec3(0.075, 0.11, 0.06)), 0.03); // ears
    skin = smin(skin, head, 0.05);
    take(best, hairAt(q), HAIR);
    if (gNoFrame < 0.5) {
      float near_ = box(q - vec3(0.0, 0.0, 0.27), vec3(0.62, 0.2, 0.33), 0.0);
      take(best, near_ > 0.25 ? near_ : framesAt(q), FRAME);
    }
    if (uShades > 0.01) {
      float near_ = box(q - vec3(0.0, (1.0 - uShades) * 1.3, 0.45), vec3(0.5, 0.2, 0.2), 0.0);
      take(best, near_ > 0.25 ? near_ : shadesAt(q), SHADES);
    }
  } else skin = min(skin, headBound);
  take(best, skin, SKIN);

  if (uBeret > 0.3) take(best, beretAt(q), BERET);
  float hand = length(p - vec3(0.86, -0.3, 0.3)) - 0.5;
  take(best, hand > 0.25 ? hand : propAt(p), PROP);
  best.x *= min(tall, fat);
  return best;
}

/* The point on screen, taken back into the figure's own space. */
vec3 figure(vec3 world) {
  vec3 p = uBody * world;
  float fat = 1.0 - uSquash * 0.5;
  return vec3(p.x / fat, (p.y + 1.18) / (1.0 + uSquash) - 1.18, p.z / fat);
}

float noise3(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  #define H(o) fract(sin(dot(i + o, vec3(127.1, 311.7, 74.7))) * 43758.5453)
  return mix(mix(mix(H(vec3(0, 0, 0)), H(vec3(1, 0, 0)), f.x), mix(H(vec3(0, 1, 0)), H(vec3(1, 1, 0)), f.x), f.y),
             mix(mix(H(vec3(0, 0, 1)), H(vec3(1, 0, 1)), f.x), mix(H(vec3(0, 1, 1)), H(vec3(1, 1, 1)), f.x), f.y), f.z);
}

vec3 normalAt(vec3 p) {
  const vec2 k = vec2(1.0, -1.0);
  const float h = 0.003;
  return normalize(k.xyy * map(p + k.xyy * h).x + k.yyx * map(p + k.yyx * h).x + k.yxy * map(p + k.yxy * h).x + k.xxx * map(p + k.xxx * h).x);
}

float line2(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}
/* 1 inside the shape, with a soft edge. */
float ink(float d) { return 1.0 - smoothstep(-0.005, 0.005, d); }

float speckle(vec2 p) { return fract(sin(dot(floor(p * 170.0), vec2(12.9898, 78.233))) * 43758.5453); }

vec3 faceColour(vec3 q) {
  vec3 skin = vec3(0.69, 0.44, 0.30);
  if (q.z < 0.15) return skin;
  vec2 f = q.xy;
  vec2 m = vec2(abs(f.x), f.y);
  vec3 c = skin;
  c = mix(c, vec3(0.86, 0.32, 0.3), 0.55 * (1.0 - smoothstep(0.03, 0.17, length((m - vec2(0.33, -0.16)) * vec2(0.85, 1.15)))));
  c = mix(c, vec3(0.82, 0.55, 0.38), 0.3 * (1.0 - smoothstep(0.0, 0.1, length(f - vec2(0.0, -0.12)))));
  // Thick, nearly straight brows.
  float lift = 0.02 * uTalk;
  float brow = min(line2(m, vec2(0.115, 0.185 + lift), vec2(0.25, 0.222 + lift)), line2(m, vec2(0.25, 0.222 + lift), vec2(0.37, 0.188 + lift)));
  c = mix(c, vec3(0.09, 0.055, 0.045), ink(brow - 0.019 - 0.01 * bold() - 0.004 * speckle(f)));
  // Open almond eyes with a heavy upper lid.
  vec2 e = (m - vec2(0.248, 0.018)) / (1.0 + 0.3 * bold());
  float open = max(uLid, 0.0);
  float eye = (length(e / vec2(0.072, 0.06)) - 1.0) * 0.06;
  eye = max(eye, e.y - 0.05 * open);
  c = mix(c, vec3(0.93, 0.89, 0.85), ink(eye) * step(0.3, uLid));
  vec2 iris = vec2(f.x - sign(f.x) * 0.248, f.y - 0.018);
  c = mix(c, vec3(0.13, 0.07, 0.045), ink(max(length(iris) - 0.046, eye)) * step(0.3, uLid));
  c = mix(c, vec3(1.0), ink(length(iris - vec2(0.018, 0.02)) - 0.018) * step(0.3, uLid));
  c = mix(c, vec3(1.0), ink(length(iris - vec2(-0.018, -0.018)) - 0.008) * step(0.3, uLid));
  c = mix(c, vec3(0.1, 0.055, 0.04), ink(abs(length(e - vec2(0.0, -0.012)) - 0.08) - 0.008) * step(0.028, e.y) * step(abs(e.x), 0.072));
  c = mix(c, vec3(0.1, 0.055, 0.04), ink(abs(e.y) - 0.01) * step(abs(e.x), 0.065) * step(uLid, 0.3));
  if (uDizzy > 0.5) {
    float r = length(e);
    float swirl = fract(r * 34.0 - atan(e.y, e.x * sign(f.x)) / 6.28318 - uTime * 3.0);
    c = mix(c, mix(vec3(0.95), vec3(0.09), step(0.5, swirl)), ink(r - 0.07));
  }
  // Moustache: full and dark, drooping a little past the lips.
  float grain = speckle(f);
  float tash = min(line2(m, vec2(0.02, -0.298), vec2(0.15, -0.312)), line2(m, vec2(0.15, -0.312), vec2(0.245, -0.375)));
  float thick = 0.016 + 0.022 * smoothstep(0.0, 0.2, m.x);
  c = mix(c, vec3(0.13, 0.075, 0.055), (1.0 - smoothstep(thick * 0.6, thick * 1.5, tash)) * (0.78 + 0.22 * grain));
  // Stubble: along the jaw, round the chin, and a patch under the lip.
  float chin = 1.0 - smoothstep(0.1, 0.26, length((f - vec2(0.0, -0.68)) * vec2(0.8, 1.25)));
  float jaw = smoothstep(-0.43, -0.6, f.y - m.x * m.x * 0.9) * smoothstep(0.1, 0.24, m.x);
  float soul = 1.0 - smoothstep(0.015, 0.055, line2(vec2(f.x, f.y), vec2(0.0, -0.5), vec2(0.0, -0.54)));
  float beard = max(max(chin * 0.85, jaw * 0.6), soul);
  c = mix(c, vec3(0.2, 0.12, 0.09), beard * (0.14 + 0.24 * grain));
  // The smile: wide, closed and a little lopsided. It opens when talking.
  float curve = -0.415 + f.x * f.x * 1.6 + f.x * 0.02;
  float wide = smoothstep(0.19, 0.16, abs(f.x));
  c = mix(c, vec3(0.62, 0.27, 0.22), 0.75 * ink(abs(f.y - curve + 0.022) - 0.017) * smoothstep(0.14, 0.08, abs(f.x)));
  c = mix(c, vec3(0.3, 0.1, 0.085) * (1.0 - 0.8 * bold()), ink(abs(f.y - curve) - 0.009 - 0.014 * bold()) * wide);
    if (uTalk > 0.03) {
    float drop = 0.11 * uTalk * max(0.0, 1.0 - f.x * f.x / 0.022);
    float inside = max(f.y - curve, curve - drop - f.y);
    vec3 mouth = mix(vec3(0.2, 0.03, 0.04), vec3(0.83, 0.33, 0.33), ink(f.y - (curve - drop * 0.55)));
    mouth = mix(mouth, vec3(0.97, 0.95, 0.9), ink(curve - 0.026 - f.y));
    c = mix(c, mouth, ink(inside) * wide);
  }
  return c;
}

vec3 scarfColour(vec3 p) {
  vec3 base = vec3(0.30, 0.28, 0.21);
  // A key pattern: nested squares, in orange and cream.
  vec2 g = vec2(p.x * 8.0 + 0.3, p.y * 8.0);
  vec2 cell = floor(g);
  vec2 f = abs(fract(g) - 0.5);
  float square = max(f.x, f.y);
  float ringA = step(0.3, square) * step(square, 0.4);
  float ringB = step(square, 0.14);
  vec3 orange = vec3(0.86, 0.36, 0.12), cream = vec3(0.78, 0.74, 0.62);
  vec3 tone = mod(cell.y, 3.0) < 1.0 ? orange : cream;
  float gap = step(0.0, fract(g.x) - 0.5) * step(abs(fract(g.y) - 0.5), 0.09);
  return mix(base, tone, max(ringA * (1.0 - gap), ringB));
}

vec3 propColour(vec3 p) {
  vec2 c = p.xy - vec2(0.86, -0.42) - uHandLag;
  if (uProp < 0.5) {
    // A phone with an app on it.
    vec2 s = c - vec2(0.0, 0.1);
    if (rect2(s, vec2(0.11, 0.215), 0.025) > 0.0) return vec3(0.05);
    vec3 col = vec3(0.97, 0.96, 0.93);
    col = mix(col, vec3(0.082, 0.216, 0.878), ink(rect2(s - vec2(0.0, 0.12), vec2(0.085, 0.055), 0.02)));
    col = mix(col, vec3(1.0, 0.847, 0.302), ink(rect2(s - vec2(-0.045, 0.0), vec2(0.04, 0.04), 0.012)));
    col = mix(col, vec3(0.855, 0.122, 0.173), ink(rect2(s - vec2(0.045, 0.0), vec2(0.04, 0.04), 0.012)));
    col = mix(col, vec3(0.75), ink(rect2(s - vec2(0.0, -0.08), vec2(0.085, 0.012), 0.01)));
    col = mix(col, vec3(0.05), ink(rect2(s - vec2(0.0, -0.155), vec2(0.085, 0.028), 0.028)));
    return col;
  }
  if (uProp < 1.5) return vec3(1.0, 0.79, 0.16);
  if (uProp < 2.5) {
    vec2 s = c - vec2(0.02, 0.12);
    float tri = max(-s.x - 0.07, abs(s.y) * 0.87 + s.x * 0.5 - 0.06);
    return mix(vec3(0.855, 0.122, 0.173), vec3(0.98), ink(tri));
  }
  vec2 s = c - vec2(0.0, 0.1);
  if (rect2(s, vec2(0.235, 0.155), 0.02) > 0.0) return vec3(0.62, 0.64, 0.68);
  vec2 a = vec2(abs(s.x), s.y);
  float d = min(line2(a, vec2(0.085, 0.06), vec2(0.16, 0.0)), line2(a, vec2(0.16, 0.0), vec2(0.085, -0.06)));
  d = min(d, line2(s, vec2(-0.03, -0.08), vec2(0.03, 0.08)));
  return mix(vec3(0.05, 0.06, 0.09), vec3(1.0, 0.847, 0.302), ink(d - 0.014));
}

/* What the chrome version mirrors: a pale studio with black flags, softboxes and the site's colours. */
float band(float v, float at, float half_, float soft) { return 1.0 - smoothstep(half_ - soft, half_ + soft, abs(v - at)); }
vec3 mirror(vec3 r) {
  float a = atan(r.x, r.z) + uTime * 0.12;
  float y = r.y;
  vec3 c = mix(vec3(0.07, 0.07, 0.085), vec3(0.93, 0.91, 0.87), smoothstep(-0.4, 0.5, y));
  c = mix(c, vec3(0.03), band(y, 0.34, 0.08, 0.025) * step(0.1, sin(a * 2.0)));
  c = mix(c, vec3(0.082, 0.216, 0.878), band(y, -0.08, 0.12, 0.02));
  c = mix(c, vec3(0.855, 0.122, 0.173), band(y, -0.46, 0.13, 0.04) * smoothstep(0.55, 0.9, sin(a + 2.2)));
  c = mix(c, vec3(1.0, 0.847, 0.302), band(y, 0.58, 0.11, 0.05) * smoothstep(0.7, 0.95, sin(a - 0.6)));
  c += vec3(1.3) * band(y, 0.66, 0.1, 0.02) * smoothstep(0.35, 0.45, sin(a * 3.0 + 1.0));
  c += vec3(0.8) * smoothstep(0.93, 0.99, sin(a * 5.0)) * smoothstep(0.75, 0.2, abs(y - 0.1));
  return c;
}

void main() {
  vec2 sc = (gl_FragCoord.xy * uCell - uCentre) / uUnit;
  vec3 ro = vec3(0.0, 0.0, 6.0);
  vec3 rd = normalize(vec3(sc, 0.0) - ro);
  // Skip every pixel that cannot touch the figure: a box round it, however far it has turned.
  vec3 inv = 1.0 / rd;
  vec3 t1 = (vec3(-1.35, -1.45, -1.25) - ro) * inv;
  vec3 t2 = (vec3(1.35, 1.6, 1.25) - ro) * inv;
  vec3 enter = min(t1, t2), exit_ = max(t1, t2);
  float t = max(max(enter.x, enter.y), enter.z);
  float far = min(min(exit_.x, exit_.y), exit_.z);
  if (t > far) { o = vec4(0.0); return; }
  float pixel = 1.0 / uUnit / 6.0;
  float closest = 9.0, closestT = t;
  bool hit = false;
  for (int i = 0; i < 110; i++) {
    float d = map(ro + rd * t).x;
    if (d / t < closest) { closest = d / t; closestT = t; }
    if (d < 0.0012) { hit = true; break; }
    t += d * 0.9;
    if (t > far) break;
  }
  float cover = hit ? 1.0 : 1.0 - smoothstep(0.0, pixel * 1.6, closest);
  if (cover <= 0.0) { o = vec4(0.0); return; }
  if (!hit) t = closestT;
  vec3 p = ro + rd * t;
  vec3 n = normalAt(p);
  float id = map(p).y;
  vec3 local = figure(p);
  vec3 q = headSpace(local);

  vec3 base;
  float shine = 0.0; // only glass and screens get any
  if (id == SKIN) { base = q.y > -0.85 && length(q) < 0.98 ? faceColour(q) : vec3(0.69, 0.44, 0.30); }
  else if (id == HAIR) { base = mix(vec3(0.095, 0.068, 0.058), vec3(0.165, 0.11, 0.085), smoothstep(0.2, 0.9, q.y));
    // Light on top of each curl, dark down between them.
    base *= mix(1.6, 0.45, smoothstep(-0.012, 0.028, coilsAt(q))); }
  else if (id == SHADES) { base = vec3(0.02) + vec3(0.9) * step(abs(q.x * 0.8 + q.y - 0.1 - 0.12 * sign(q.x)), 0.018); shine = 0.35; }
  else if (id == WATCH) { base = vec3(0.045); }
  else if (id == THREAD) { base = vec3(0.78, 0.07, 0.09); }
  else if (id == BERET) { base = vec3(0.8, 0.11, 0.14); }
  else if (id == FRAME) {
    // Clear acetate: what is behind shows through, warmed and slightly bent.
    gNoFrame = 1.0;
    float back = t;
    vec3 bent = normalize(rd + n * 0.05);
    for (int i = 0; i < 40; i++) {
      float d = map(ro + bent * back).x;
      if (d < 0.002 || back > far) break;
      back += max(d * 0.9, 0.004);
    }
    vec3 bp = ro + bent * back;
    float bid = map(bp).y;
    gNoFrame = 0.0;
    vec3 bq = headSpace(figure(bp));
    vec3 behind = bid == HAIR ? vec3(0.1, 0.065, 0.05) : faceColour(bq);
    base = mix(behind, vec3(0.86, 0.87, 0.9), 0.52);
    shine = 0.22;
  }
  else if (id == FLEECE) {
    base = vec3(0.27, 0.35, 0.49);
    float zip = step(abs(local.x), 0.012) * step(0.2, local.z) * step(local.y, -0.5);
    base = mix(base, vec3(0.75, 0.77, 0.8), zip);
    base *= 0.95 + 0.1 * noise3(local * 38.0);
  }
  else if (id == SCARF) {
    base = scarfColour(local) * (0.94 + 0.12 * noise3(local * 60.0));
  }
  else { base = propColour(local); shine = 0.06; }
  if (uChrome > 0.5 && uChrome < 1.5 && id != HAIR) {
    // The same little one, cast in metal: each part keeps its colour as a tint.
    vec3 tint = base;
    if (id == SKIN) tint = vec3(0.96, 0.94, 0.92) * pow(clamp(base / vec3(0.69, 0.44, 0.30), 0.0, 1.05), vec3(1.7));
    else if (id == HAIR) tint = vec3(0.2, 0.21, 0.26);
    else if (id == FLEECE) tint = mix(vec3(0.3, 0.46, 1.0), vec3(1.0), step(0.6, base.r));
    else if (id == SCARF) tint = min(base * 1.6, vec3(1.0));
    else if (id == FRAME) tint = vec3(1.0, 0.76, 0.3);
    gNoFrame = 0.0;
    vec3 r = reflect(rd, n);
    vec3 env = mirror(r);
    // The face mirrors a calmer room, so the features can be read.
    float calm = id == SKIN && q.z > 0.15 ? 0.8 : 0.0;
    env = mix(env, vec3(0.72 + 0.22 * r.y), calm);
    float ao = clamp(1.0 - 2.2 * (0.12 - map(p + n * 0.12).x), 0.35, 1.0);
    vec3 col = env * tint * ao + pow(1.0 - max(dot(n, -rd), 0.0), 3.0) * 0.3;
    col = col / (1.0 + max(col - 0.85, 0.0));
    o = vec4(col * cover, cover);
    return;
  }
  if (bold() > 0.5) {
    // A brighter palette for printing in characters.
    if (id == HAIR) base = vec3(0.2, 0.17, 0.3);
    else if (id == FLEECE) base *= 0.8;
    else if (id == FRAME) base = vec3(0.04); // dark rims read against the pale face
  }
  // Clay under a big soft window: light wraps round the forms, shadows stay warm, nothing mirrors.
  vec3 albedo = pow(clamp(base, 0.0, 1.0), vec3(2.2));
  vec3 key = normalize(vec3(-0.45, 0.6, 0.8));
  float soft = 1.0;
  float u = 0.09;
  for (int i = 0; i < 16 && dot(n, key) > -0.45; i++) {
    float d = map(p + key * u).x;
    soft = min(soft, 2.6 * d / u);
    u += clamp(d, 0.03, 0.2);
    if (soft < 0.0 || u > 1.4) break;
  }
  soft = smoothstep(0.0, 1.0, soft);
  float ao = 0.0;
  for (int i = 1; i <= 4; i++) {
    float h = 0.055 * float(i);
    ao += (h - map(p + n * h).x) / float(i);
  }
  gNoFrame = 0.0;
  ao = clamp(1.0 - 1.45 * ao, 0.35, 1.0);
  float nl = dot(n, key);
  float wrap = clamp((nl + 0.45) / 1.45, 0.0, 1.0);
  float diff = wrap * wrap * (0.62 + 0.38 * soft);
  vec3 ambient = mix(vec3(0.34, 0.25, 0.22), vec3(0.5, 0.5, 0.54), 0.5 + 0.5 * n.y);
  vec3 col = albedo * (ambient * ao + vec3(1.02, 0.95, 0.86) * diff * (0.75 + 0.25 * ao));
  col += albedo * vec3(0.3, 0.07, 0.03) * smoothstep(0.6, -0.1, nl) * ao * (id == SKIN ? 1.0 : 0.25);
  // The faintest bloom at the edges, as on velvet.
  col += albedo * pow(1.0 - max(dot(n, -rd), 0.0), 3.0) * 0.35 * ao;
  col += shine * pow(max(dot(n, normalize(key - rd)), 0.0), 70.0);
  // The lenses: a faint glaze with two slanted reflections, seen in front of the eyes.
  if (uShades < 0.5 && (id == SKIN || id == HAIR)) {
    vec3 a0 = headSpace(figure(ro));
    vec3 ad = headSpace(figure(ro + rd)) - a0;
    float tl = (0.535 - a0.z) / ad.z;
    vec3 g = a0 + ad * tl;
    if (tl > 0.0 && tl < t + 0.02 && rect2(vec2(abs(g.x) - 0.262, g.y), vec2(0.183, 0.136), 0.05) < 0.0) {
      float slant = g.x * 0.75 + g.y - (g.x > 0.0 ? 0.2 : -0.13) - g.x * 0.0;
      col = col * vec3(0.97, 0.99, 1.0) + 0.09 * smoothstep(0.018, 0.01, abs(slant)) + 0.05 * smoothstep(0.009, 0.004, abs(slant + 0.05));
    }
  }
  col = col / (1.0 + max(col - 0.8, 0.0) * 0.7);
  col = pow(clamp(col, 0.0, 1.0), vec3(0.4545));
  col += (noise3(vec3(gl_FragCoord.xy, 1.0)) - 0.5) / 220.0;
  o = vec4(col * cover, cover);
}`;

/* The ASCII version: the figure is drawn one pixel to a character cell, then each cell is printed as a glowing
   character on black, heavier where the picture is lighter. Outlines are picked out so the face can be read. */
const PRINT = `#version 300 es
precision highp float;
uniform sampler2D uScene, uGlyphs;
uniform vec2 uCell;
uniform vec3 uInk;
out vec4 o;
float light(ivec2 at) {
  vec4 c = texelFetch(uScene, at, 0);
  return dot(c.rgb / max(c.a, 0.001), vec3(0.3, 0.55, 0.15));
}
void main() {
  vec2 at = gl_FragCoord.xy / uCell;
  ivec2 here = ivec2(floor(at));
  vec4 c = texelFetch(uScene, here, 0);
  if (c.a < 0.35) discard;
  vec3 rgb = c.rgb / c.a;
  float l = light(here);
  // How sharply the picture changes here: eyes, lips, rims and edges.
  float edge = max(abs(light(here + ivec2(1, 0)) - light(here - ivec2(1, 0))), abs(light(here + ivec2(0, 1)) - light(here - ivec2(0, 1))));
  float weight = clamp(pow(l, 0.9) * 1.55, 0.2, 0.999);
  float which = 1.0 + floor(weight * 9.0);
  vec2 inside = fract(at);
  float ink = min(1.0, texture(uGlyphs, vec2((which + inside.x) / 10.0, 1.0 - inside.y)).a * 1.6);
  // Lifted hard, so dark hair still shows and the skin glows.
  vec3 glow = clamp(pow(max(mix(vec3(l), rgb, 1.25), 0.0), vec3(0.6)) * 1.3 + 0.06, 0.0, 1.0);
  // Eyes, brows and the mouth stay dim against the bright face.
  glow *= mix(0.3, 1.0, smoothstep(0.04, 0.2, l));
  if (l < 0.12 && rgb.r < 0.2) glow = max(glow, vec3(0.2, 0.22, 0.34));
  glow = mix(glow, vec3(1.0), smoothstep(0.25, 0.6, edge) * 0.35);
  // One colour at a time (the picked card's), from deep to nearly white. Brightness alone draws the figure.
  float tone = clamp((dot(glow, vec3(0.3, 0.55, 0.15)) - 0.5) * 1.7 + 0.66, 0.0, 1.0);
  vec3 deep = uInk * vec3(0.86, 0.74, 0.86), pale = mix(uInk, vec3(1.0), 0.38);
  vec3 mono = tone < 0.6 ? mix(deep, uInk, tone / 0.6) : mix(uInk, pale, (tone - 0.6) / 0.4);
  vec3 back = vec3(0.047);
  o = vec4(mix(mix(back, mono, 0.26), min(mono * 1.12, 1.0), ink), 1.0);
}`;

export type Look = "clay" | "chrome" | "ascii";

/** The ASCII ink for each card: blue, butter, red, and white for the black one. */
const INKS = [
  [0.14, 0.3, 1],
  [1, 0.76, 0.02], // warm, so its shades go amber and not olive
  [0.95, 0.17, 0.21],
  [0.86, 0.85, 0.82],
];

export type Mini = {
  /** Where the middle of the head is on the canvas. */
  head: () => [number, number];
  /** Whether this point is on the head, so it can be taken hold of. */
  over: (x: number, y: number) => boolean;
  grab: (x: number, y: number) => boolean;
  /** Lets go of the head; true if it had been pulled far enough to count. */
  release: () => boolean;
  /** Turns round once and comes back in another look. */
  become: (look: Look) => void;
  dizzy: () => void;
  prop: (n: number) => void;
  talk: (seconds: number) => void;
  point: (x: number, y: number) => void;
  leave: () => void;
  poke: () => void;
  destroy: () => void;
};

export function createMini(canvas: HTMLCanvasElement, style: Look = "clay"): Mini | null {
  const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const shader = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error("Mini shader:", gl.getShaderInfoLog(s));
    return s;
  };
  const program = gl.createProgram()!;
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const at = (n: string) => gl.getUniformLocation(program, n);
  const u = {
    centre: at("uCentre"), unit: at("uUnit"), time: at("uTime"), lid: at("uLid"), talk: at("uTalk"),
    prop: at("uProp"), pop: at("uPop"), wave: at("uWave"), head: at("uHead"), body: at("uBody"), bob: at("uBob"), shades: at("uShades"), beret: at("uBeret"), dizzy: at("uDizzy"), squash: at("uSquash"), handLag: at("uHandLag"), chrome: at("uChrome"), cell: at("uCell"),
  };

  gl.uniform2f(u.cell, 1, 1);

  // All three looks are ready from the start, so it can change in the middle of a turn.
  const printer = createPrinter(gl, shader);
  if (!printer) return null;
  gl.useProgram(program);
  let look_ = style;
  let coming: Look | null = null;
  let turnedAt = -99;
  let pulled = 0;

  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pointer = { x: 0, y: 0, on: false };
  const look = { x: 0, y: 0 };
  let unit = 1;
  let quality = 1;
  let slow = 0;
  let raf = 0;
  let seen = true;
  let born = 0;
  let last = 0;
  let now = 0;
  let prop = 0;
  let next = 0;
  let pop = still ? 1 : 0;
  let popV = 0;
  let jump = 0;
  let jumpV = 0;
  let talkUntil = 0;
  // The head sits on a spring, like a bobblehead.
  const bob = { x: 0, y: 0, vx: 0, vy: 0 };
  let held: { x: number; y: number } | null = null;
  let spunAt = -99;
  let dizzyUntil = 0;
  let shades = 0;
  let beret = 0;
  const ink = [...INKS[0]];
  // More springs: where it looks, how squashed it is, and the hands trailing behind.
  const lookV = { x: 0, y: 0 };
  const squash = { v: 0, s: 0 };
  const hands = { x: 0, y: 0, vx: 0, vy: 0 };
  let airborne = false;

  const size = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const scale = Math.min(1.75, window.devicePixelRatio || 1) * quality;
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    unit = Math.min(w * 0.315, h * 0.222);
    gl.useProgram(program);
    printer.resize(canvas.width, canvas.height, scale);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.centre, canvas.width / 2, canvas.height / 2);
    gl.uniform1f(u.unit, unit * (canvas.width / Math.max(1, w)));
    wake();
  };

  const turn = (yaw: number, pitch: number, roll: number) => {
    const [a, b, c, d, e, f] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
    // Column-major, and already inverted: it takes a point on screen back into the figure.
    const y = [a, 0, b, 0, 1, 0, -b, 0, a];
    const x = [1, 0, 0, 0, c, -d, 0, d, c];
    const z = [e, -f, 0, f, e, 0, 0, 0, 1];
    return mul3(x, mul3(y, z));
  };

  const draw = (t: number) => {
    // It climbs up into view when the page opens.
    const rise = still ? 0 : Math.pow(1 - Math.min(1, t / 1.1), 3) * -1.6;
    const dazed = t < dizzyUntil;
    const talking = t < talkUntil ? 0.25 + 0.75 * Math.abs(Math.sin(t * 13) * Math.sin(t * 5.3 + 1)) : 0;
    const lift = 0.04 + rise + Math.sin(t * 2) * 0.012 + Math.max(0, jump);
    gl.uniform2f(u.bob, bob.x + Math.sin(t * 1.05) * 0.012, bob.y - (talking > 0 ? Math.abs(Math.sin(t * 6.5)) * 0.022 : 0));
    gl.uniform1f(u.squash, squash.s + Math.sin(t * 2) * 0.008);
    gl.uniform2f(u.handLag, hands.x + Math.sin(t * 1.7) * 0.012, hands.y + Math.sin(t * 2.3) * 0.02);
    gl.uniform1f(u.shades, shades);
    gl.uniform1f(u.beret, beret);
    gl.uniform1f(u.dizzy, dazed ? 1 : 0);
    gl.uniform1f(u.unit, unit * (canvas.width / Math.max(1, canvas.clientWidth)));
    gl.uniform2f(u.centre, canvas.width / 2, canvas.height / 2 + lift * unit * (canvas.height / Math.max(1, canvas.clientHeight)));
    gl.uniform1f(u.time, t);
    gl.uniform1f(u.lid, (t % 3.6) < 0.13 || (t % 9.4) < 0.11 || ((t + 0.28) % 9.4) < 0.11 ? 0 : 1);
    gl.uniform1f(u.talk, talking);
    gl.uniform1f(u.prop, prop);
    gl.uniform1f(u.pop, Math.max(0, pop));
    // A wave every so often.
    const w = Math.max(0, Math.sin(t * 0.7 + 1));
    gl.uniform1f(u.wave, still ? 0 : Math.min(1, w * 2.2) * (0.85 + 0.15 * Math.sin(t * 11)));
    gl.uniformMatrix3fv(u.head, false, turn(look.x * 0.5, look.y * 0.28 - bob.y * 0.9, Math.sin(t * 1.1) * 0.05 - look.x * 0.06 - lookV.x * 0.03 + bob.x * 1.3 + (dazed ? Math.sin(t * 8) * 0.18 : 0)));
    // The motion card sends it all the way round.
    const spin = Math.min(1, Math.max(0, (t - spunAt) / 1.1));
    gl.uniformMatrix3fv(u.body, false, turn(look.x * 0.16 + Math.sin(t * 0.8) * 0.05 + (spin < 1 ? spin * spin * (3 - 2 * spin) * Math.PI * 2 : 0), 0, jump * 0.2));
    // The new look is put on while its back is turned.
    if (coming && t - turnedAt > 0.55) {
      look_ = coming;
      coming = null;
    }
    const printing = look_ === "ascii";
    gl.uniform1f(u.chrome, look_ === "chrome" ? 1 : printing ? 2 : 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, printing ? printer.frame : null);
    gl.viewport(0, 0, printing ? printer.cols : canvas.width, printing ? printer.rows : canvas.height);
    gl.uniform2f(u.cell, printing ? printer.cell[0] : 1, printing ? printer.cell[1] : 1);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (printing) {
      // The colour slides over to the new card's.
      INKS[next].forEach((v, i) => (ink[i] += (v - ink[i]) * (still ? 1 : 0.12)));
      printer.print(canvas.width, canvas.height, ink);
      gl.useProgram(program);
    }
  };

  const onHead = (x: number, y: number) =>
    Math.hypot((x - canvas.clientWidth / 2) / unit, (canvas.clientHeight / 2 - y) / unit - 0.4) < 0.78;

  const tick = (ms: number) => {
    born ||= ms;
    now = still ? 1 : (ms - born) / 1000;
    const gap = last ? (ms - last) / 1000 : 0.016;
    last = ms;
    const dt = Math.min(0.033, gap);
    // The thing in the hand shrinks away, and the next one springs up.
    const aim = prop === next ? 1 : 0;
    popV = (popV + (aim - pop) * 200 * dt) * Math.pow(0.000008, dt);
    pop += popV * dt;
    if (prop !== next && pop < 0.12) prop = next;
    const idle = !pointer.on;
    const tx = idle ? Math.sin(now * 0.6) * 0.45 : Math.max(-1, Math.min(1, pointer.x / 2.2));
    const ty = idle ? Math.sin(now * 0.9) * 0.15 : Math.max(-1, Math.min(1, (pointer.y - 0.3) / 1.6));
    // A loose spring, so the head overshoots a touch and settles.
    lookV.x = (lookV.x + (tx - look.x) * 48 * dt) * Math.pow(0.00035, dt);
    lookV.y = (lookV.y + (ty - look.y) * 48 * dt) * Math.pow(0.00035, dt);
    look.x += lookV.x * dt;
    look.y += lookV.y * dt;
    jumpV -= 9 * dt;
    const wasUp = airborne;
    airborne = jump > 0.015;
    // Landing squashes it flat; leaving the ground stretches it.
    if (wasUp && !airborne) {
      squash.v -= 0.8;
      bob.vy -= 0.45;
      hands.vy -= 0.7;
    }
    squash.v = (squash.v + ((airborne ? Math.max(-0.05, jumpV * 0.05) : 0) - squash.s) * 260 * dt) * Math.pow(0.002, dt);
    squash.s = Math.max(-0.16, Math.min(0.14, squash.s + squash.v * dt));
    hands.vx = (hands.vx + (-lookV.x * 0.05 - hands.x) * 110 * dt) * Math.pow(0.03, dt);
    hands.vy = (hands.vy + (-jumpV * 0.05 - hands.y) * 110 * dt) * Math.pow(0.03, dt);
    hands.x = Math.max(-0.12, Math.min(0.12, hands.x + hands.vx * dt));
    hands.y = Math.max(-0.14, Math.min(0.14, hands.y + hands.vy * dt));
    jump = Math.max(0, jump + jumpV * dt);
    if (jump === 0 && jumpV < 0) jumpV = 0;
    if (held) {
      bob.x += (held.x - bob.x) * Math.min(1, dt * 18);
      bob.y += (held.y - bob.y) * Math.min(1, dt * 18);
      bob.vx = bob.vy = 0;
    } else {
      bob.vx = (bob.vx - bob.x * 190 * dt) * Math.pow(0.04, dt);
      bob.vy = (bob.vy - bob.y * 190 * dt) * Math.pow(0.04, dt);
      bob.x += bob.vx * dt;
      bob.y += bob.vy * dt;
    }
    shades += ((next === 3 ? 1 : 0) - shades) * Math.min(1, dt * 7);
    beret += ((next === 1 ? 1 : 0) - beret) * Math.min(1, dt * 7);
    draw(now);
    // A phone saving its battery draws 30 times a second on purpose: that is not being slow, and must not cost it
    // sharpness. The opening is left out too, being busy for reasons of its own.
    slow = gap > 0.06 && gap < 0.2 && window.__introDone !== false ? slow + 1 : Math.max(0, slow - 1);
    raf = seen && !still ? requestAnimationFrame(tick) : 0;
    if (slow > 45 && quality > 0.7) {
      slow = 0;
      quality -= 0.15;
      size();
    }
  };
  const wake = () => {
    if (!raf) {
      last = 0;
      raf = requestAnimationFrame(tick);
    }
  };

  const io = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen) wake();
  });
  io.observe(canvas);
  const ro = new ResizeObserver(size);
  ro.observe(canvas);
  size();

  return {
    prop: (n) => {
      if (n !== next) {
        bob.vy -= 0.6;
        if (n === 2 && !still) spunAt = now;
        jumpV = n === 2 ? 1.8 : 0.7;
        squash.v -= 0.5;
        hands.vy += 0.8;
      }
      next = n;
      if (still) prop = n;
      wake();
    },
    talk: (seconds) => (talkUntil = now + seconds),
    point: (x, y) => {
      const next_ = { x: (x - canvas.clientWidth / 2) / unit, y: (canvas.clientHeight / 2 - y) / unit, on: true };
      if (held) {
        const pull = (v: number) => Math.max(-0.3, Math.min(0.3, v));
        held = { x: pull(next_.x * 0.45), y: pull((next_.y - 0.3) * 0.35) };
        pulled = Math.max(pulled, Math.hypot(held.x - bob.x, held.y - bob.y), Math.hypot(held.x, held.y));
      }
      Object.assign(pointer, next_);
    },
    over: (x, y) => onHead(x, y),
    head: () => [canvas.clientWidth / 2 + bob.x * unit, canvas.clientHeight / 2 - (0.4 + bob.y) * unit],
    // Takes hold of the head, if that is what is under the finger.
    grab: (x, y) => {
      if (!onHead(x, y)) return false;
      held = { x: bob.x, y: bob.y };
      pulled = 0;
      return true;
    },
    release: () => {
      const far = held !== null && pulled > 0.17;
      held = null;
      pulled = 0;
      return far;
    },
    become: (next_) => {
      if (still) {
        look_ = next_;
        wake();
        return;
      }
      coming = next_;
      turnedAt = now;
      spunAt = now;
      jumpV = 1.8;
      squash.v -= 0.5;
    },
    dizzy: () => {
      dizzyUntil = now + 3;
      bob.vx += 3;
    },
    leave: () => (pointer.on = false),
    poke: () => {
      jumpV = 1.3;
      squash.v -= 1.0;
      bob.vx += (Math.random() - 0.5) * 4;
      bob.vy -= 1.6;
    },
    destroy: () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
    },
  };
}

function createPrinter(gl: WebGL2RenderingContext, shader: (type: number, src: string) => WebGLShader) {
  const program = gl.createProgram()!;
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, PRINT));
  gl.bindAttribLocation(program, 0, "p");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;

  const texture = (unit: number, filter: number) => {
    const t = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  const glyphs = document.createElement("canvas");
  glyphs.width = 400;
  glyphs.height = 64;
  const g = glyphs.getContext("2d")!;
  g.font = "bold 58px ui-monospace, Menlo, monospace";
  g.textAlign = "center";
  g.textBaseline = "middle";
  [..." .:-=+*#%@"].forEach((c, i) => g.fillText(c, i * 40 + 20, 34));
  texture(1, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, glyphs);

  const scene = texture(0, gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const frame = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, scene, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  const cellAt = gl.getUniformLocation(program, "uCell");
  const inkAt = gl.getUniformLocation(program, "uInk");
  const printer = {
    frame,
    cols: 1,
    rows: 1,
    cell: [1, 1] as [number, number],
    resize(width: number, height: number, scale: number) {
      printer.cell = [Math.max(4, 4.8 * scale), Math.max(6, 7 * scale)];
      printer.cols = Math.ceil(width / printer.cell[0]);
      printer.rows = Math.ceil(height / printer.cell[1]);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, scene);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, printer.cols, printer.rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    },
    print(width: number, height: number, ink: number[]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, width, height);
      gl.useProgram(program);
      gl.uniform1i(gl.getUniformLocation(program, "uScene"), 0);
      gl.uniform1i(gl.getUniformLocation(program, "uGlyphs"), 1);
      gl.uniform2f(cellAt, printer.cell[0], printer.cell[1]);
      gl.uniform3f(inkAt, ink[0], ink[1], ink[2]);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
  return printer;
}

function mul3(a: number[], b: number[]) {
  const o = new Array(9).fill(0);
  for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) o[c * 3 + r] += a[k * 3 + r] * b[c * 3 + k];
  return o;
}
