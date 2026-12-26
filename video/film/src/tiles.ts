// The store: 5,041 real product photos placed by a function of the beat, projected on the CPU and drawn
// with WebGL2. Each frame is the average of several sub-frames, which gives true motion blur and smooth edges.
import { BEAT, C, FIELDS, Fmt, L, clamp, fieldAt, gap, inOut, keys, lerp, out, prog, rand, soft, spring } from "./kit";
import { Easing } from "remotion";
import demos from "../data/demos.json";
import wallList from "../wall.json";

type Sheet = { cols: number; w: number; h: number; W: number; H: number };
export type Scene = { G: number; count: number; focus: [number, number]; place: number[]; near: number[]; heroes: string[]; picture: number[][]; logo: number[][]; atlas: Record<"wall" | "near" | "hero", Sheet> };
const TW = 200, TH = 255.4, SX = 214, SY = 269.4, D = 1600;     // tile, wall pitch and camera distance (world units)
const TEX = { wall: 0, near: 1, hero: 2, source: 3, shadow: 4, solid: 5 };
const pullEase = Easing.bezier(0.42, 0, 0.08, 1);
const WALL_S = 0.62;                                             // scale of the wall on screen
const searches = demos.searches as Record<string, { results: { sku: string }[] }>;

type Cam = { x: number; y: number; s: number; yaw: number; pitch: number; ox: number; oy: number };
type Quad = { x: number; y: number; z?: number; w: number; h: number; rx?: number; ry?: number; rz?: number; tex: number; id?: number; crop?: number[]; a?: number; r?: number; pivot?: number };

const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec2 uv; layout(location=2) in vec2 k; layout(location=3) in vec4 box; layout(location=4) in float r;
uniform vec2 jit; out vec2 vUv; out vec2 vK; out vec4 vB; out float vR;
void main(){ gl_Position = vec4(p.xy + jit * p.z, 0., p.z); vUv = uv; vK = k; vB = box; vR = r; }`;
const FS = `#version 300 es
precision highp float; in vec2 vUv; in vec2 vK; in vec4 vB; in float vR; out vec4 o;
uniform sampler2D wall, near, hero, source;
float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
void main(){
  vec4 a = texture(wall, vUv), n = texture(near, vUv), h = texture(hero, vUv), s = texture(source, vUv);
  int t = int(vK.x + .5); float d = box(vB.xy, vB.zw, vR), al = vK.y;
  if (t == 4) { float e = 1. - smoothstep(-70., 40., d); o = vec4(vec3(.05, .055, .06), 1.) * e * e * al; return; }
  vec3 c = t == 0 ? a.rgb : t == 1 ? n.rgb : t == 2 ? h.rgb : t == 3 ? s.rgb : vec3(.086, .094, .106);
  al *= d > 0. ? 0. : 1.; o = vec4(c, 1.) * al; }`;
const FULL = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
const BG = `#version 300 es
precision highp float; uniform vec3 a, b; uniform vec3 circle; uniform float H; out vec4 o;
void main(){ vec2 p = vec2(gl_FragCoord.x, H - gl_FragCoord.y); o = vec4(distance(p, circle.xy) < circle.z ? b : a, 1.); }`;
const COPY = `#version 300 es
precision highp float; uniform sampler2D t; uniform float k; out vec4 o; void main(){ o = vec4(texelFetch(t, ivec2(gl_FragCoord.xy), 0).rgb * k, 1.); }`;

export class Store {
  private gl: WebGL2RenderingContext; private prog: Record<string, WebGLProgram> = {};
  private vbo: WebGLBuffer; private vao: WebGLVertexArrayObject; private data: Float32Array; private n = 0;
  private tex: WebGLTexture[] = []; private sceneT: WebGLTexture; private accT: WebGLTexture; private sceneF: WebGLFramebuffer; private accF: WebGLFramebuffer;
  private cam: Cam = { x: 0, y: 0, s: 1, yaw: 0, pitch: 0, ox: 0, oy: 0 };
  private nearOf = new Map<number, number>(); private heroOf = new Map<string, number>();
  private pic: { i: number; crop: number[]; c: number; r: number }[]; private logoAt = new Map<number, number[]>();

  constructor(canvas: HTMLCanvasElement, private S: Scene, imgs: ImageBitmap[], private F: Fmt) {
    const gl = (this.gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false, alpha: false })!);
    if (!gl.getExtension("EXT_color_buffer_float")) throw new Error("no float render targets");
    const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    S.near.forEach((i, k) => this.nearOf.set(i, k)); S.heroes.forEach((s, k) => this.heroOf.set(s, k));
    this.pic = S.picture.map(([i, x, y, s, c, r]) => ({ i, crop: [x, y, s], c, r }));
    // The six results sit in the picture as themselves. If one of them is also a wall photo elsewhere in it, the
    // photo it displaced takes that cell, so all 5,041 cells show different products.
    const six = searches.pink.results.map((r) => r.sku), [c0, c1, r0, r1] = this.block(), isSix = (p: { i: number }) => six.includes(wallList[p.i].sku);
    const inBlock = (p: { c: number; r: number }) => p.c >= c0 && p.c <= c1 && p.r >= r0 && p.r <= r1, free = this.pic.filter((p) => inBlock(p) && !isSix(p));
    this.pic.filter((p) => !inBlock(p) && isSix(p)).forEach((p, k) => { const q = free[k]; [p.i, q.i, p.crop, q.crop] = [q.i, p.i, q.crop, p.crop]; });
    const shown = new Set([...six, ...this.pic.filter((p) => !inBlock(p)).map((p) => wallList[p.i].sku)]);
    if (shown.size !== S.count) throw new Error(`the picture shows ${shown.size} different products, not ${S.count}`);
    S.logo.forEach((l) => this.logoAt.set(l[0], l));
    const make = (vs: string, fs: string) => {
      const p = gl.createProgram()!;
      for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) { const s = gl.createShader(t)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)!); gl.attachShader(p, s); }
      gl.linkProgram(p); return p;
    };
    this.prog = { quad: make(VS, FS), bg: make(FULL, BG), copy: make(FULL, COPY) };
    for (const im of imgs) {
      const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LOD, 4);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      this.tex.push(t); im.close();
    }
    const target = (fmt: number, type: number) => {
      const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, fmt, F.W, F.H, 0, gl.RGBA, type, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      const f = gl.createFramebuffer()!; gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return [t, f] as const;
    };
    [this.sceneT, this.sceneF] = target(gl.RGBA8, gl.UNSIGNED_BYTE); [this.accT, this.accF] = target(gl.RGBA16F, gl.HALF_FLOAT);
    const max = S.count + 200; this.data = new Float32Array(max * 4 * 12);
    this.vao = gl.createVertexArray()!; gl.bindVertexArray(this.vao); this.vbo = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo); gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    [3, 2, 2, 4, 1].reduce((o, n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 48, o); return o + n * 4; }, 0);
    const idx = new Uint32Array(max * 6); for (let i = 0; i < max; i++) idx.set([0, 1, 2, 2, 1, 3].map((k) => i * 4 + k), i * 6);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  }

  /** First and last column and row of the six results inside the picture. */
  private block() { const [c, r] = this.S.focus; return this.F.V ? [c - 1, c + 1, r, r + 1] : [c - 3, c + 2, r, r]; }

  // ───────── projection ─────────
  private flat() { this.cam = { x: this.F.W / 2, y: this.F.H / 2, s: 1, yaw: 0, pitch: 0, ox: 0, oy: 0 }; }
  private put(q: Quad) {
    const { cam, F, S, data } = this, { W, H } = F, rx = q.rx ?? 0, ry = q.ry ?? 0, rz = q.rz ?? 0;
    const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
    const Y = Math.cos(cam.yaw), Ys = Math.sin(cam.yaw), P = Math.cos(cam.pitch), Ps = Math.sin(cam.pitch), grow = q.tex === TEX.shadow ? 50 : 0;
    let u0 = 0, v0 = 0, u1 = 1, v1 = 1;
    if (q.tex <= TEX.hero) {
      const a = S.atlas[(["wall", "near", "hero"] as const)[q.tex]], id = q.id!, [x, y, s] = q.crop ?? [0, 0, 1], X = (id % a.cols) * a.w, Yy = Math.floor(id / a.cols) * a.h, e = 0.6;
      u0 = (X + e + x * (a.w - 2 * e)) / a.W; u1 = (X + e + (x + s) * (a.w - 2 * e)) / a.W; v0 = (Yy + e + y * (a.h - 2 * e)) / a.H; v1 = (Yy + e + (y + s) * (a.h - 2 * e)) / a.H;
    }
    if (cy * cx < 0) [u0, u1] = [u1, u0];                        // the back of a photo shows the photo, not its mirror image
    const at = this.n * 48, hw = q.w / 2, hh = q.h / 2; let minX = 9, maxX = -9, minY = 9, maxY = -9;
    for (let k = 0; k < 4; k++) {
      const lx = (k & 1 ? 1 : -1) * (hw + grow), ly = (k & 2 ? 1 : -1) * (hh + grow), py = ly + (q.pivot ?? 0);
      const x1 = lx * cz - py * sz, y1 = lx * sz + py * cz, y2 = y1 * cx, z2 = y1 * sx, x3 = x1 * cy + z2 * sy, z3 = -x1 * sy + z2 * cy;
      const wx = (q.x + x3 - cam.x) * cam.s, wy = (q.y - (q.pivot ?? 0) + y2 - cam.y) * cam.s, wz = ((q.z ?? 0) + z3) * cam.s;
      const vx = wx * Y + wz * Ys, vz = -wx * Ys + wz * Y, vy = wy * P - vz * Ps, vz2 = wy * Ps + vz * P;
      const w = (D - vz2) / D; if (w < 0.04) return;
      const X = ((vx / w + cam.ox) / W) * 2, Yc = (-(vy / w + cam.oy) / H) * 2;
      minX = Math.min(minX, X); maxX = Math.max(maxX, X); minY = Math.min(minY, Yc); maxY = Math.max(maxY, Yc);
      data.set([X * w, Yc * w, w, k & 1 ? u1 : u0, k & 2 ? v1 : v0, q.tex, q.a ?? 1, lx, ly, hw, hh, q.r ?? 3], at + k * 12);
    }
    if (minX > 1 || maxX < -1 || minY > 1 || maxY < -1) return;  // off screen
    this.n++;
  }
  private photo(i: number, q: Omit<Quad, "tex" | "id">, close = true) {
    const k = close ? this.nearOf.get(i) : undefined;
    this.put({ ...q, tex: k === undefined ? TEX.wall : TEX.near, id: k ?? i });
  }
  private hero(sku: string, q: Omit<Quad, "tex" | "id">, shade = 0.34) {
    if (shade) this.put({ ...q, y: q.y + 26, tex: TEX.shadow, a: shade * (q.a ?? 1) * Math.abs(Math.cos(q.ry ?? 0)) });
    this.put({ ...q, tex: TEX.hero, id: this.heroOf.get(sku)!, r: 5 });
  }

  // ───────── the wall ─────────
  private wall(b: number) {
    if ((b > 18.6 && b < 24) || (b > 32 && b < 38) || (b > 48.2 && b < 55) || b > 60.95) return;
    const { S, F } = this, { G, place } = S, g = gap(b, F) / WALL_S, mid = (G - 1) / 2, list: (Quad & { i: number })[] = [];
    const dive = prog(b, 57, 59.2, inOut), src = this.sourceSlot(b);
    const s1 = F.V ? 5.6 : 4.9;
    this.cam = { x: lerp(0, src.x, Math.min(1, dive * 3)), y: lerp(0, src.y, Math.min(1, dive * 3)), s: Math.exp(lerp(Math.log(WALL_S), Math.log(s1), dive)), yaw: keys(b, [[0, 0.85], [1.4, 0]], out), pitch: keys(b, [[0, 0.5], [1.4, 0]], out), ox: 0, oy: 0 };
    if (b < 1.4) this.cam.s = lerp(0.95, WALL_S, prog(b, 0, 1.4));
    const near = b < 1.5 ? 35 : 12;
    for (let r = Math.ceil(mid - near); r <= mid + near; r++) for (let c = Math.ceil(mid - near); c <= mid + near; c++) {
      const i = place[r * G + c], k = r * G + c, low = r >= mid, dir = r % 2 ? 1 : -1, j = rand(k);
      const q: Quad & { i: number } = { i, tex: 0, w: TW, h: TH, z: 0, x: (c - mid) * SX + dir * ((b % 128) - 20) * 9, y: (r - mid + 0.5) * SY };
      if (b < 57) q.y += (low ? 1 : -1) * (b >= 16 && b < 24 ? gap(15.9, F) / WALL_S : b >= 30 && b < 38 ? gap(29.9, F) / WALL_S : b >= 46 && b < 55 ? gap(45.9, F) / WALL_S : b > 55 ? 0 : g);
      if (b < 1.4) q.z = (1 - prog(b, 0, 1.4)) * (j - 0.5) * 500;
      if (b >= 15.9 && b < 24) {                                 // the crowd parts: everything rushes past the lens
        const p = Math.max(0, (b - 15.95 - j * 0.35) / 1.5) ** 1.7, a = Math.atan2(q.y, q.x) + (j - 0.5) * 0.5;
        q.x += Math.cos(a) * p * 2600; q.y += Math.sin(a) * p * 2600; q.z = p * 2300 * (0.4 + j); q.rx = p * (rand(k + 9) - 0.5) * 5; q.ry = p * (rand(k + 5) - 0.5) * 6;
      }
      if (b >= 24 && b < 26) q.x += dir * (1 - prog(b, 24 + j * 0.05 + (Math.abs(r - mid) % 4) * 0.12, 25.1, out)) * 3600;      // rows close like rails
      if (b >= 30 && b < 38) q.x += dir * (Math.max(0, b - 30 - (Math.abs(r - mid) % 3) * 0.07) / 1.5) ** 2.2 * 5200;           // and rush out again
      if (b >= 38 && b < 40) q.y += (c % 2 ? 1 : -1) * (1 - prog(b, 38 + (Math.abs(c - mid) % 4) * 0.13, 39.45, out)) * 3600;     // columns drop in
      const wave = (Math.abs(c - mid) + Math.abs(r - mid)) * 0.09;
      if (b >= 46 && b < 55) { q.ry = prog(b, 46 + wave, 46.7 + wave, soft) * 1.5708; if (q.ry > 1.55) continue; }                // turned over, one by one
      if (b >= 55 && b < 57) { q.ry = -(1 - prog(b, 55.5 + wave * 0.7, 56.1 + wave * 0.7, out)) * 1.5708; if (q.ry < -1.55) continue; }
      if (dive > 0) { if (c === src.c && r === src.r) continue; const dx = q.x - src.x, dy = q.y - src.y, d = Math.hypot(dx, dy); q.x += (dx / d) * dive * 60; q.y += (dy / d) * dive * 60; q.z = dive * 90 * (0.5 + j); }
      list.push(q);
    }
    if (b > 15.9 && b < 24) list.sort((m, n) => m.z! - n.z!);
    for (const q of list) this.photo(q.i, q);
  }
  private sourceSlot(b: number) {
    const mid = (this.S.G - 1) / 2, c = 36, r = 34;
    return { c, r, x: (c - mid) * SX + (r % 2 ? 1 : -1) * ((b % 128) - 20) * 9, y: (r - mid + 0.5) * SY };
  }

  // ───────── results ─────────
  private results(b: number) {
    const { F } = this, l = L(F), { w, h } = l.card, sku = (k: string, i: number) => searches[k].results[i].sku;
    this.flat();
    if (b >= 16 && b < 25.2) for (const i of [1, 2, 3, 4, 5, 0]) {                       // one gown, then all six
      const s = l.slot(i, b, 18.4, 24.6), big = F.V ? { w: 760, h: 970, y: 830 } : { w: 590, h: 753, y: 660 };
      const at = i ? 18.2 + i * 0.2 : 16.3, a = spring(b, at, i ? 11 : 9, 0.72), m = i ? 1 : spring(b, 18.1, 11, 0.8), pan = i ? s.x : lerp(F.W / 2, s.x, m);
      if (b < at) continue;
      this.hero(sku("gown", i), i ? { x: lerp(F.W / 2, s.x, a), y: lerp(F.H * 0.62, s.y, a), z: lerp(-2600, 0, a), w, h, ry: (1 - a) * (i % 2 ? 1.6 : -1.6) }
        : { x: pan, y: lerp(big.y, s.y, m), z: lerp(-2200, 0, a) + (1 - m) * Math.max(0, b - 16) * 14, w: lerp(big.w, w, m), h: lerp(big.h, h, m), ry: (1 - a) * 2.4 });
    }
    if (b >= 30 && b < 39.6) for (let i = 0; i < 6; i++) {                                // hung on a rail, still swinging
      const s = l.slot(i, b, 31, 39), row = F.V && i > 2 ? -1 : 1, at = 30.15 + (i % 3) * 0.16 + (F.V ? 0 : i * 0.08), a = spring(b, at, 8.5, 0.86), t = Math.max(0, b - at) * BEAT;
      const swing = row * 0.34 * Math.exp(-t * 1.25) * Math.cos(t * 5.2) * clamp(t * 6);
      if (b >= at) this.hero(sku("blazer", i), { x: s.x + row * (1 - a) * 1900, y: s.y, w, h, rz: swing, pivot: h / 2 + 30 });
    }
    if (b >= 46.2 && b < 56.8) {                                                          // a carousel: every language spins it, the same dresses come back
      const cw = F.V ? 590 : 420, R = F.V ? 700 : 900, list: { i: number; a: number }[] = [], up = spring(b, 46.2, 7, 0.8);
      const turn = (1 - up) * -4 + (Math.min(b, 53.6) - 46) * 0.02 - 0.08 + prog(b, 49.3, 51.2, soft) * Math.PI * 2 + prog(b, 51.85, 53.6, soft) * Math.PI * 2;
      for (let i = 0; i < 6; i++) list.push({ i, a: (i * Math.PI) / 3 + turn });
      list.sort((m, n) => Math.cos(m.a) - Math.cos(n.a));
      this.cam.pitch = 0.1;
      for (const { i, a } of list) this.hero(sku("robe", i), { x: F.W / 2 + Math.sin(a) * R, y: (F.V ? 822 : 668) + (1 - up) * 1500, z: (Math.cos(a) - 1) * R, w: cw, h: cw * 1.2766, ry: a }, 0.3);
      this.cam.pitch = 0;
    }
    const th = { x: F.W / 2 + l.thumb.dx, y: l.field.top };
    if (b >= 66 && b < 80) for (let i = 0; i < 6; i++) {                                  // dealt from the photo, then turned over for each color
      const s = l.slot(i, b, 66.5, 80), a = spring(b, 66.05 + i * 0.13, 11, 0.76), wv = (F.V ? (i % 3) + Math.floor(i / 3) : i) * 0.1; if (b < 66.06 + i * 0.13) continue;
      const f1 = prog(b, 70.95 + wv, 71.9 + wv, inOut), f2 = prog(b, 75.95 + wv, 76.9 + wv, inOut), k = f2 > 0.5 ? "pink" : f2 > 0 || f1 > 0.5 ? "blue" : "green", f = f1 + f2;
      this.hero(sku(k, i), { x: lerp(th.x, s.x, a), y: lerp(th.y, s.y, a), z: Math.sin((f % 1) * Math.PI) * 220, w: lerp(l.thumb.w, w, a), h: lerp(l.thumb.h, h, a), ry: (f % 1) * Math.PI, rz: (1 - a) * (i - 2.5) * 0.3 });
    }
  }
  private source(b: number) {
    if (b < 55.5 || b > 67) return;
    const { F } = this, l = L(F);
    if (b < 60.9) {
      if (b < 57) { const s = this.sourceSlot(b); this.put({ x: s.x, y: s.y, w: TW, h: TH, tex: TEX.source, ry: -(1 - prog(b, 55.6, 56.2, out)) * 1.5708 }); return; }
      const s = this.sourceSlot(b); this.put({ x: s.x, y: s.y - 8 * prog(b, 57, 59.2, inOut), w: TW, h: TH, z: 0, tex: TEX.source, r: 1.5 }); return;
    }
    this.flat();
    const s1 = F.V ? 5.6 : 4.9, m = spring(b, 60.9, 9, 0.85), k = prog(b, 65.5, 66.2, inOut), p = l.photo;
    const q = { x: lerp(lerp(F.W / 2, p.x, m), F.W / 2 + l.thumb.dx, k), y: lerp(lerp(F.H / 2 - 8 * s1, p.y, m), l.field.top, k), w: lerp(lerp(TW * s1, p.w, m), l.thumb.w, k), h: lerp(lerp(TH * s1, p.h, m), l.thumb.h, k), ry: (m - m * m) * 0.5 };
    if (b < 66.2) { this.put({ ...q, y: q.y + 26, tex: TEX.shadow, a: 0.3 * m }); this.put({ ...q, tex: TEX.source, r: 6 }); }
  }

  // ───────── the picture and the logo ─────────
  private picCam(b: number) {
    const { F, S } = this, l = L(F), [fc, fr] = S.focus, s0 = F.V ? 1.8 : l.card.dx / TW, mid = (S.G - 1) / 2, H = S.G * TH;
    const s1 = F.V ? 0.0806 : 0.136, pull = prog(b, 87.55, 91.9, pullEase);
    const face = F.V ? 0 : -H * 0.17;
    let s = Math.exp(lerp(Math.log(s0), Math.log(s1), pull)), oyK = 1 - pull;
    const c0 = { x: ((F.V ? fc : fc - 0.5) - mid) * TW + (F.V ? 0 : 0), y: (fr + (F.V ? 0.5 : 0) - mid) * TH };
    const k = clamp((s - s1) / (s0 - s1)) * 0 + clamp(((1 / s - 1 / s0) / (1 / s1 - 1 / s0)));   // keeps the zoom centered while it speeds up
    let y = lerp(c0.y, face, k);
    if (F.V) s *= lerp(1, 0.955, clamp((b - 91.9) / 9.1)); else { const w = prog(b, 94, 96, inOut); s = Math.exp(lerp(Math.log(s), Math.log(0.0596), b > 91.9 ? w : 0)); if (b > 91.9) y = lerp(face, 0, w); }
    const slotY = F.V ? 610 + 214.5 : 664, pan = F.V ? 0 : -330;
    return { x: lerp(c0.x, 0, k), y, s, yaw: 0, pitch: 0, ox: pan * oyK, oy: (slotY - F.H / 2) * oyK };
  }
  private picture(b: number) {
    if (b < 80 || b > 101) return;
    const { S, F } = this, l = L(F), [fc, fr] = S.focus, mid = (S.G - 1) / 2, cam = (this.cam = this.picCam(b));
    const [ca, cz, ra, rz] = this.block(), cols = [ca, cz], rows = [ra, rz];
    const g = keys(b, [[80, 0], [81.6, F.V ? 250 : 240], [86.9, F.V ? 250 : 240], [87.6, 0]], soft) / (F.V ? 1.8 : l.card.dx / TW), z = clamp((Math.log(0.55) - Math.log(cam.s)) / (Math.log(0.55) - Math.log(0.16)));
    for (const { i, crop, c, r } of this.pic) {
      if (c >= cols[0] && c <= cols[1] && r >= rows[0] && r <= rows[1]) continue;
      const q = { x: (c - mid) * TW, y: (r - mid) * TH - (r < fr ? g : 0), z: 0, w: TW + 0.5 / cam.s, h: TH + 0.5 / cam.s, r: 0, rx: 0, ry: 0, crop: [crop[0] * z, crop[1] * z, lerp(1, crop[2], z)] };
      const d = Math.hypot(c - fc, r - fr);
      if (b < 87.55) { if (d > 8) continue; const j = rand(c * 91 + r), a = spring(b, 80.1 + d * 0.28 + j * 1.6, 8, 0.85); if (a === 0) continue; const e = 1 - a; q.x += (c - fc) * 500 * e; q.y += (r - fr) * 500 * e; q.z = 1100 * e; q.rx = e * (j - 0.5) * 4; q.ry = e * 2; }
      this.photo(i, q, cam.s > 0.3);
    }
    const gr = prog(b, 80.2, 81.6, inOut), R = L(F);                                      // the six results close ranks and become part of it
    for (let n = 0; n < 6; n++) {
      const c = cols[0] + (F.V ? n % 3 : n), r = fr + (F.V ? Math.floor(n / 3) : 0), sku = searches.pink.results[n].sku;

      this.put({ x: (c - mid) * TW, y: (r - mid) * TH, w: lerp(R.card.w / cam.s, TW + 0.5 / cam.s, b < 88 ? gr : 1), h: lerp(R.card.h / cam.s, TH + 0.5 / cam.s, b < 88 ? gr : 1), tex: TEX.hero, id: this.heroOf.get(sku)!, r: 0 });
    }
  }
  private logo(b: number) {
    if (b < 101) return;
    const { S, F } = this, l = L(F).logo, mid = (S.G - 1) / 2, c0 = this.picCam(101), list: (Quad & { i: number })[] = [];
    this.flat();
    for (const { i, crop, c, r } of this.pic) {
      const x0 = F.W / 2 + ((c - mid) * TW - c0.x) * c0.s, y0 = F.H / 2 + ((r - mid) * TH - c0.y) * c0.s, w0 = TW * c0.s + 0.5, h0 = TH * c0.s + 0.5, j = rand(i), to = this.logoAt.get(i);
      if (!to) {
        const p = Math.max(0, (b - 101 - j * 0.9) / 2) ** 2, a = Math.atan2(y0 - F.H / 2, x0 - F.W / 2) + (j - 0.5);
        if (p > 1.6) continue;
        list.push({ i, tex: 0, x: x0 + Math.cos(a) * p * 1100, y: y0 + Math.sin(a) * p * 1100, z: p * 1250, w: w0, h: h0, rx: p * 4 * (j - 0.5), ry: p * 5 * (rand(i + 3) - 0.5), crop, r: 0 });
      } else {
        const [, x, y, s, lc, lr] = to, p = prog(b, 101.4 + j * 1.5, 103.4 + j * 1.5, inOut), a = Math.sin(p * Math.PI);
        const flip = prog(b, 113.6 + (lc + lr) * 0.03, 114.8 + (lc + lr) * 0.03, inOut);
        const m = clamp(p * 2), cr = [lerp(crop[0], x, m), lerp(crop[1], y, m), lerp(crop[2], s, m)];
        list.push({ i, tex: 0, x: lerp(x0, l.x + (lc - 13.5) * l.c, p) + a * (j - 0.5) * 500, y: lerp(y0, l.y + (lr - 15.5) * l.c * 1.25, p) - a * 160, z: a * (500 + 500 * j) + 1, w: lerp(w0, l.c + 0.3, p), h: lerp(h0, l.c * 1.25 + 0.3, p), ry: p * Math.PI * 2 + flip * Math.PI * 2, crop: cr, r: 0 });
      }
    }
    if (b < 105.2) list.sort((m, n) => m.z! - n.z!);
    for (const q of list) this.photo(q.i, q, false);
  }

  // ───────── frame ─────────
  draw(b: number, frameBeats: number) {
    const { gl, F } = this, { W, H } = F, still = b > 105.5 && !(b > 113.5 && b < 117), fast = [[0, 1.5], [15.9, 18], [24, 25.4], [30, 32.2], [38, 39.6], [49.3, 56.6], [57, 59.4], [87.5, 92.2], [101, 105.5]].some(([x, y]) => b >= x && b < y), N = still ? 8 : fast ? 32 : 12;
    gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.accF); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    const halton = (i: number, p: number) => { let f = 1, r = 0; while (i > 0) { f /= p; r += f * (i % p); i = Math.floor(i / p); } return r; };
    for (let n = 0; n < N; n++) {
      const t = Math.max(0, b + ((n + 0.5) / N - 0.5) * 0.7 * frameBeats);
      this.n = 0; this.source0(t);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.sceneF); gl.disable(gl.BLEND);
      this.background(t);
      gl.useProgram(this.prog.quad); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      ["wall", "near", "hero", "source"].forEach((name, k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, this.tex[k]); gl.uniform1i(gl.getUniformLocation(this.prog.quad, name), k); });
      gl.uniform2f(gl.getUniformLocation(this.prog.quad, "jit"), ((halton(n + 1, 2) - 0.5) * 2) / W, ((halton(n + 1, 3) - 0.5) * 2) / H);
      gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data.subarray(0, this.n * 48));
      gl.drawElements(gl.TRIANGLES, this.n * 6, gl.UNSIGNED_INT, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.accF); gl.blendFunc(gl.ONE, gl.ONE); this.copy(this.sceneT, 1 / N);
    }
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); this.copy(this.accT, 1); gl.finish();
  }
  private source0(t: number) {
    // Drawing order is the stacking order: results sit behind the wall that covers them.
    if (t < 56) { this.results(t); this.wall(t); this.source(t); }
    else if (t < 66) { this.results(t); this.wall(t); if (t < 60.9) this.wallCamSource(t); else this.source(t); }
    else { this.results(t); this.source(t); this.picture(t); this.logo(t); }
  }
  private wallCamSource(t: number) { this.source(t); }
  private background(t: number) {
    const { gl, F } = this, i = fieldAt(t), l = L(F), rgb = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16) / 255) as [number, number, number], p = this.prog.bg;
    const [at, col, from] = FIELDS[i], R = prog(t, at, at + (from === "button" ? 1 : 0.5), soft) * Math.hypot(F.W, F.H) * 1.05;
    const x = from === "button" ? F.W / 2 + l.field.w / 2 - 130 : F.W / 2, y = from === "button" ? (at < 50 ? l.field.mid : at === 66 ? l.field.top + (l.photoField - l.field.top) * 0.24 : l.field.top) : F.H / 2;
    gl.useProgram(p); gl.uniform3f(gl.getUniformLocation(p, "a"), ...rgb(FIELDS[Math.max(0, i - 1)][1])); gl.uniform3f(gl.getUniformLocation(p, "b"), ...rgb(col));
    gl.uniform3f(gl.getUniformLocation(p, "circle"), x, y, i === 0 ? 1e6 : R); gl.uniform1f(gl.getUniformLocation(p, "H"), F.H); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  private copy(t: WebGLTexture, k: number) {
    const { gl } = this, p = this.prog.copy; gl.useProgram(p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.uniform1i(gl.getUniformLocation(p, "t"), 0); gl.uniform1f(gl.getUniformLocation(p, "k"), k); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
export const COLORS = C;
