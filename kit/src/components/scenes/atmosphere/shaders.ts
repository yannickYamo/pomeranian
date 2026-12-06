// The atmospheres, each one fragment shader: a nebula, a spiral galaxy, an eclipse, a
// planet's horizon, an aurora and a sky torn open onto light. Every one is drawn from
// noise on the spot, so there is no file to load, and it takes four colours: the ground
// and three lights. `scene(uv)` gets the pixel with the origin in the middle and the
// height running from -0.5 to 0.5.
export type AtmosphereKind = "nebula" | "galaxy" | "eclipse" | "horizon" | "aurora" | "rift";

export interface AtmosphereColors {
  /** The darkest tone; also the page colour behind the canvas. */
  ground: string;
  /** The three lights, from the widest to the brightest. */
  a: string;
  b: string;
  c: string;
}

export const VERTEX = `#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const HEAD = `#version 300 es
precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_pointer;
uniform vec3 u_ground, u_a, u_b, u_c;
out vec4 o;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5; mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = m * p; a *= 0.5; }
  return v;
}
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
// One layer of stars: a point in some cells, each with its own size and its own twinkle.
float stars(vec2 uv, float density) {
  vec2 g = floor(uv * density), f = fract(uv * density) - 0.5;
  float h = hash(g);
  vec2 at = (vec2(hash(g + 1.7), hash(g + 9.2)) - 0.5) * 0.7;
  float twinkle = 0.65 + 0.35 * sin(u_time * (0.6 + h * 2.0) + h * 40.0);
  return smoothstep(0.09 * h, 0.0, length(f - at)) * step(0.86, h) * twinkle;
}
float field(vec2 uv) { return stars(uv, 70.0) + 0.6 * stars(uv * 1.9 + 3.1, 110.0); }
`;

const TAIL = `
void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / u_res.y;
  vec3 col = scene(uv);
  col = col / (1.0 + 0.25 * col);
  col = pow(max(col, 0.0), vec3(1.0 / 2.2));
  col += (hash(gl_FragCoord.xy + fract(u_time)) - 0.5) / 255.0;
  o = vec4(max(col, 0.0), 1.0);
}`;

// Clouds of gas folded into themselves (noise fed back into its own position), with dust
// lanes that hide the stars behind them.
const NEBULA = `
vec3 scene(vec2 uv) {
  float t = u_time * 0.02;
  vec2 p = uv * 1.25 + u_pointer * 0.04;
  vec2 q = vec2(fbm(p + t), fbm(p + vec2(5.2, 1.3) - t));
  vec2 r = vec2(fbm(p + 3.0 * q + vec2(1.7, 9.2) + t * 0.7), fbm(p + 3.0 * q + vec2(8.3, 2.8) - t * 0.5));
  float f = fbm(p + 3.0 * r);
  float gas = smoothstep(0.28, 0.72, f);
  vec3 col = u_ground + u_a * gas * 1.9;
  col += u_b * smoothstep(0.42, 0.78, r.y) * gas * 2.8;
  col += u_c * pow(smoothstep(0.52, 0.8, r.x * (0.5 + f)), 2.0) * 2.4;
  col *= 0.35 + 0.65 * smoothstep(0.2, 0.6, fbm(p * 2.3 - r * 2.0));
  col += field(uv + u_pointer * 0.015) * (1.0 - gas * 0.75);
  return col * (1.0 - 0.4 * dot(uv, uv));
}`;

// A disc seen from above its edge: two arms wound on a logarithmic spiral, knots of light
// along them, a bright core, and the far stars around it.
const GALAXY = `
vec3 scene(vec2 uv) {
  float t = u_time * 0.04;
  vec2 p = rot(0.45) * (uv - u_pointer * 0.02);
  p.y *= 2.3;
  float r = length(p), a = atan(p.y, p.x);
  float wind = a * 2.0 - log(r + 0.02) * 5.0 + t;
  float arms = pow(sin(wind) * 0.5 + 0.5, 1.6);
  float cloud = fbm(vec2(cos(a), sin(a)) * (2.0 + r * 9.0) + vec2(-t * 0.6, r * 7.0));
  float disc = exp(-r * 3.4);
  float knots = pow(noise(vec2(wind * 1.5, r * 26.0)), 5.0) * arms;
  vec3 col = u_ground;
  col += u_a * disc * (0.2 + arms) * (0.45 + cloud) * 1.5;
  col += u_b * disc * (pow(arms, 3.0) * cloud * 1.6 + knots * 5.0);
  col += u_c * exp(-r * 13.0) * 1.8 + vec3(1.0) * exp(-r * 42.0);
  col += field(uv + u_pointer * 0.01) * (1.0 - min(disc * 1.6, 0.9));
  return col * (1.0 - 0.35 * dot(uv, uv));
}`;

// A dark disc in front of a star: the corona streams outwards in flames, with a thin
// bright ring where the edge is.
const ECLIPSE = `
vec3 scene(vec2 uv) {
  vec2 p = uv - vec2(0.0, 0.1) - u_pointer * 0.015;
  float R = 0.2, r = length(p), a = atan(p.y, p.x), out_ = max(r - R, 0.0);
  vec2 ring = vec2(cos(a), sin(a));
  float n = fbm(ring * 2.2 + vec2(0.0, -u_time * 0.07) + r * 3.0 - u_time * 0.12);
  float fine = fbm(ring * 7.0 + r * 9.0 - u_time * 0.3);
  float flame = exp(-out_ * (5.0 + 20.0 * n)) * (0.55 + 0.6 * fine);
  float rays = pow(noise(ring * 9.0 + u_time * 0.03), 3.0) * exp(-out_ * 3.4);
  vec3 col = u_ground + field(uv) * smoothstep(0.1, 0.5, out_);
  col += u_b * exp(-out_ * 3.6) * 0.3 + u_a * (flame * 1.5 + rays * 0.6) + u_c * exp(-out_ * 38.0) * 1.7;
  float disc = smoothstep(R + 0.003, R - 0.003, r);
  return mix(col, u_ground * 0.35, disc);
}`;

// A planet's edge from orbit: the air glows in a thin line and a wide haze, the night side
// carries scattered lights, and the star behind it sits where the pointer leans.
const HORIZON = `
vec3 scene(vec2 uv) {
  vec2 c = vec2(0.0, -1.56);
  float R = 1.42, d = length(uv - c) - R;
  float along = atan(uv.x - c.x, uv.y - c.y);
  float sun = exp(-pow((along - 0.16 - u_pointer.x * 0.12) * 4.0, 2.0));
  vec3 col = u_ground + field(uv + vec2(u_time * 0.002, 0.0)) * smoothstep(0.0, 0.3, d);
  float above = max(d, 0.0);
  col += u_a * exp(-above * 7.0) * (0.5 + 1.3 * sun) + u_c * exp(-above * 60.0) * (0.9 + 2.2 * sun);
  if (d < 0.0) {
    vec2 s = vec2(along * 8.0 + u_time * 0.006, d * 8.0);
    float land = fbm(s * 1.6), depth = exp(d * 9.0);
    float lights = stars(s * 0.9, 55.0) * smoothstep(0.42, 0.6, land) * 3.0 * (1.0 - sun) * exp(d * 2.0);
    vec3 night = u_ground * 0.6 + u_b * land * 0.2 + u_c * lights;
    col = night + (u_a * 1.1 + u_c * 0.7) * depth * (0.4 + 1.6 * sun) * (0.55 + 0.6 * land);
  }
  return col;
}`;

// Four curtains of light, each hanging from its own wavering line and fading upwards,
// streaked along its length.
const AURORA = `
vec3 scene(vec2 uv) {
  float t = u_time * 0.04;
  vec3 col = u_ground + field(uv) * 0.9;
  for (int i = 0; i < 3; i++) {
    float k = float(i);
    float x = uv.x * (0.7 + k * 0.3) + k * 3.7 + u_pointer.x * 0.04 * (k + 1.0);
    float base = -0.2 + 0.13 * k + 0.5 * (fbm(vec2(x * 1.3 + t * (1.0 + k * 0.3), k * 5.0 + t)) - 0.5);
    float h = uv.y - base;
    float lit = smoothstep(0.35, 0.7, fbm(vec2(x * 1.7 - t * 2.0, k * 9.0)));
    float band = smoothstep(-0.004, 0.012, h) * exp(-max(h, 0.0) * (5.5 - k));
    float streak = 0.35 + 0.65 * pow(noise(vec2(x * 60.0, t * 4.0 + k)), 1.5);
    col += mix(u_a, u_b, k / 2.0) * band * streak * lit * 1.5 + u_c * exp(-abs(h) * 90.0) * lit * 0.5;
  }
  return col;
}`;

// A clouded sky with a tear through it: ragged edges that breathe open, another sky seen
// through the gap, and its light spilling over the clouds beside it.
const RIFT = `
vec3 scene(vec2 uv) {
  float t = u_time * 0.03;
  vec2 p = rot(-0.5) * uv;
  float along = p.y, wander = (fbm(vec2(along * 2.2, t)) - 0.5) * 0.34;
  float ragged = (fbm(vec2(along * 13.0, p.x * 5.0 + t * 2.0)) - 0.5) * 0.07;
  float breath = 0.75 + 0.25 * sin(u_time * 0.25) + length(u_pointer) * 0.25;
  float width = 0.11 * breath * smoothstep(0.62, 0.1, abs(along)) + ragged;
  float d = abs(p.x - wander) - width;
  float cloud = fbm(uv * 2.4 + vec2(t, -t * 0.6) + fbm(uv * 4.0 - t) * 0.7);
  vec3 sky = mix(u_ground, u_b, smoothstep(0.25, 0.85, cloud) * 0.55);
  sky += u_a * exp(-max(d, 0.0) * 5.5) * (0.35 + cloud) * 0.9 + u_c * exp(-max(d, 0.0) * 46.0) * 0.9;
  float core = exp(-pow((p.x - wander) / max(width, 0.004), 2.0) * 1.5);
  vec3 beyond = u_ground * 0.4 + field(uv * 1.3 + 7.0) + u_a * 0.35 + (u_c * 1.5 + 0.4) * core;
  return mix(sky, beyond, smoothstep(0.004, -0.004, d)) * (1.0 - 0.3 * dot(uv, uv));
}`;

const SCENES: Record<AtmosphereKind, string> = { nebula: NEBULA, galaxy: GALAXY, eclipse: ECLIPSE, horizon: HORIZON, aurora: AURORA, rift: RIFT };

/** The whole fragment shader for one atmosphere. */
export const fragmentOf = (kind: AtmosphereKind) => `${HEAD}${SCENES[kind]}${TAIL}`;

/** Each atmosphere's own colours; a project passes its own to replace them. */
export const PALETTES: Record<AtmosphereKind, AtmosphereColors> = {
  nebula: { ground: "#070614", a: "#3b2a8c", b: "#c2417a", c: "#ffb37a" },
  galaxy: { ground: "#05060f", a: "#4a5fd0", b: "#e58bb4", c: "#ffe2b0" },
  eclipse: { ground: "#070405", a: "#ff6a1a", b: "#b3200c", c: "#ffd9a0" },
  horizon: { ground: "#03050c", a: "#2f7bff", b: "#3a5a8c", c: "#bfe1ff" },
  aurora: { ground: "#04070f", a: "#22d39a", b: "#7a5cff", c: "#d6fff0" },
  rift: { ground: "#0b0d18", a: "#ff9d5c", b: "#56608f", c: "#fff0c9" },
};

/** "#rrggbb" as three numbers from 0 to 1 in linear light, as the shader mixes them. */
export function rgbOf(hex: string): [number, number, number] {
  const value = /^#?([0-9a-f]{6})$/i.exec(hex.trim())?.[1] ?? "000000";
  const channel = (at: number) => (parseInt(value.slice(at, at + 2), 16) / 255) ** 2.2;
  return [channel(0), channel(2), channel(4)];
}
