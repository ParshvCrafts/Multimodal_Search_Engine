// Time, easing and layout shared by the tile renderer and the type. Everything is a pure function of the beat.
import { Easing } from "remotion";
import story from "./story.json";

export const BEAT = 60 / story.bpm;
export const C = { paper: "#eceeed", raised: "#f7f8f7", sunk: "#e0e3e1", ink: "#16181b", ink2: "#50565b", red: "#b8142c", pink: "#cf1f74", green: "#0b6b46", blue: "#1c54c8", logo: "#e0304a" };
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const out = Easing.bezier(0.16, 1, 0.3, 1);
export const inOut = Easing.bezier(0.7, 0, 0.2, 1);
export const soft = Easing.bezier(0.4, 0, 0.3, 1);
export const prog = (b: number, from: number, to: number, ease: (x: number) => number = out) => ease(clamp((b - from) / (to - from)));
/** Damped spring step response; w is stiffness per second, z < 1 overshoots. */
export const spring = (b: number, at: number, w = 13, z = 0.7) => {
  const t = (b - at) * BEAT;
  if (t <= 0) return 0;
  const wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
};
export const keys = (b: number, ks: [number, number][], ease = inOut) => {
  if (b <= ks[0][0]) return ks[0][1];
  for (let i = 0; i < ks.length - 1; i++) if (b <= ks[i + 1][0]) return lerp(ks[i][1], ks[i + 1][1], ease((b - ks[i][0]) / (ks[i + 1][0] - ks[i][0])));
  return ks[ks.length - 1][1];
};
export const rand = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export type Fmt = { W: number; H: number; V: boolean };
/** Screen positions (centers, px) that the tiles and the type have to agree on. */
export const L = ({ W, H, V }: Fmt) => ({
  field: { w: V ? 980 : 1120, h: 148, top: V ? 150 : 124, mid: H / 2 + (V ? 118 : 108) },
  headMid: H / 2 - (V ? 112 : 104),
  card: V ? { w: 322, h: 411, dx: 340, dy: 429 } : { w: 400, h: 511, dx: 420, dy: 0 },
  slot: (i: number, b: number, from: number, to: number) => V
    ? { x: W / 2 + ((i % 3) - 1) * 340, y: 610 + Math.floor(i / 3) * 429 }
    : { x: W / 2 + (i - 2.5) * 420 + lerp(330, -330, clamp((b - from) / (to - from))), y: 664 },
  photo: V ? { x: W / 2, y: 610, w: 450, h: 575 } : { x: W / 2, y: 505, w: 350, h: 447 },
  photoField: V ? 1040 : 852, photoHead: V ? 190 : 170,
  thumb: { w: 88, h: 112, dx: -(V ? 980 : 1120) / 2 + 18 + 44 },
  logo: V ? { x: W / 2, y: 312, c: 12 } : { x: W / 2, y: 232, c: 8.75 },
});

/** Half height in px of the gap the wall opens for the words. */
export const gap = (b: number, { V }: Fmt) => {
  const two = V ? 300 : 280, one = V ? 150 : 150, wide = V ? 290 : 290;
  return keys(b, [[0.6, 0], [1.5, wide], [4.3, wide], [4.75, 0], [5.4, one], [8, one], [8.4, 0], [9.1, two], [16, two], [16.5, 1400],
    [23.99, 1400], [24, 0], [25.15, 0], [26, two], [30, two], [30.01, 1400], [37.99, 1400], [38, 0], [39.55, 0], [40.4, two], [46, two], [46.01, 1400], [99, 1400]], soft);
};

/** Field color changes: [beat, color, where the color starts from]. */
export const FIELDS: [number, string, "button" | "center"][] = [
  [-1, C.paper, "center"], [16, C.red, "button"], [25.1, C.paper, "center"], [30, C.pink, "button"], [39.5, C.paper, "center"],
  [46, C.red, "button"], [56.2, C.paper, "center"], [66, C.green, "button"], [71, C.blue, "button"], [76, C.pink, "button"], [89, C.paper, "center"], [101, C.ink, "center"],
];
export const fieldAt = (b: number) => { let i = 0; while (i + 1 < FIELDS.length && FIELDS[i + 1][0] <= b) i++; return i; };
