/**
 * The way into the Lab: a hole opens where you clicked, you fly down a tunnel of light, and it opens again onto the
 * Lab. Drawn on its own canvas above everything, so the page can change underneath it.
 */
const FRAG = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes, uFrom;
uniform float uIn, uOut, uTime;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

vec3 tunnel(vec2 p, float speed) {
  float r = max(length(p), 0.001), a = atan(p.y, p.x);
  float depth = 0.32 / r + speed;
  float turn = a / 6.2831 + depth * 0.06 + sin(speed * 0.4) * 0.15;
  vec2 cell = vec2(turn * 24.0, depth * 5.0);
  vec2 f = abs(fract(cell) - 0.5);
  float line = smoothstep(0.43, 0.5, max(f.x, f.y));
  float lit = step(0.86, hash(mod(floor(cell), vec2(24.0, 97.0))));
  vec3 hue = 0.55 + 0.45 * cos(6.2831 * (depth * 0.09) + vec3(0.0, 2.1, 4.2));
  vec3 c = hue * (line * 0.9 + lit * 0.75);
  // streaks rushing past
  float s = hash(vec2(floor(turn * 140.0), 7.0));
  c += vec3(1.0, 0.92, 0.75) * step(0.9, s) * smoothstep(0.85, 1.0, fract(depth * 0.35 + s * 9.0));
  return c * smoothstep(0.02, 0.35, r);
}

void main() {
  vec2 px = gl_FragCoord.xy;
  float h = uRes.y;
  vec2 p = (px - 0.5 * uRes) / h;
  // glitching slices while the hole tears open
  float tear = uIn * (1.0 - uIn) * 4.0;
  float row = floor(px.y / (h / 28.0));
  p.x += (hash(vec2(row, floor(uTime * 18.0))) - 0.5) * 0.12 * tear * step(0.6, hash(vec2(row, 3.0)));
  float speed = uTime * 1.6 + uIn * uIn * 2.5 + uOut * uOut * 9.0;
  vec3 c = vec3(tunnel(p * 1.012, speed).r, tunnel(p, speed).g, tunnel(p * 0.988, speed).b) + vec3(0.02, 0.02, 0.06);

  // the hole that opens onto the tunnel
  float far = length(uRes) / h;
  float edge = length(px - uFrom) / h + 0.03 * sin(atan(px.y - uFrom.y, px.x - uFrom.x) * 9.0 + uTime * 12.0) * tear;
  float R = uIn * uIn * (far + 0.15);
  float inside = 1.0 - smoothstep(R - 0.004, R, edge);
  c += vec3(0.7, 0.8, 1.0) * exp(-abs(edge - R) * 40.0) * step(uIn, 0.999);

  // and the one that opens back out of it
  float Q = uOut * uOut * uOut * (far + 0.2);
  float centre = length(p);
  inside *= uOut > 0.0 ? smoothstep(Q - 0.004, Q, centre) : 1.0;
  float rim = uOut > 0.0 ? exp(-abs(centre - Q) * 28.0) * (1.0 - smoothstep(0.85, 1.0, uOut)) : 0.0;
  c += vec3(1.0, 0.85, 0.5) * rim * 1.4;
  float alpha = clamp(inside + rim, 0.0, 1.0);
  o = vec4(c * alpha, alpha);
}`;

const VERT = `#version 300 es
void main() { gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2.0 - 1.0, 0.0, 1.0); }`;

export function openPortal(x: number, y: number) {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const scale = Math.min(1, 1200 / Math.max(innerWidth, innerHeight));
  canvas.width = Math.round(innerWidth * scale);
  canvas.height = Math.round(innerHeight * scale);
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:9600";
  const program = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error("Portal shader:", gl.getShaderInfoLog(s));
    gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.viewport(0, 0, canvas.width, canvas.height);
  const at = (n: string) => gl.getUniformLocation(program, n);
  const u = { res: at("uRes"), from: at("uFrom"), in: at("uIn"), out: at("uOut"), time: at("uTime") };
  gl.uniform2f(u.res, canvas.width, canvas.height);
  gl.uniform2f(u.from, x * scale, canvas.height - y * scale);

  document.body.append(canvas);

  const state = { in: 0, out: 0 };
  const born = performance.now();
  let raf = 0;
  const draw = () => {
    raf = requestAnimationFrame(draw);
    gl.uniform1f(u.in, state.in);
    gl.uniform1f(u.out, state.out);
    gl.uniform1f(u.time, (performance.now() - born) / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  raf = requestAnimationFrame(draw);

  // Timed by the clock, so it always finishes even where frames are held back.
  const run = (key: "in" | "out", ms: number) =>
    new Promise<void>((done) => {
      const from = performance.now();
      const step = window.setInterval(() => {
        state[key] = Math.min(1, (performance.now() - from) / ms);
        if (state[key] < 1) return;
        window.clearInterval(step);
        done();
      }, 16);
    });

  return {
    cover: () => run("in", 1200),
    reveal: () => run("out", 1200),
    close() {
      cancelAnimationFrame(raf);
      canvas.remove();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
