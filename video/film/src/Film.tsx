// "The whole store moves": launch film for Interlace. Script, claims and sources: ../video.md
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, Audio, Img, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { BEAT, C, Fmt, L, clamp, gap, inOut, lerp, prog, soft, spring } from "./kit";
import { Scene, Store } from "./tiles";

const useStore = (canvas: React.RefObject<HTMLCanvasElement | null>, F: Fmt) => {
  const [store, set] = useState<Store | null>(null), [h] = useState(() => delayRender("photos", { timeoutInMilliseconds: 120000 }));
  useEffect(() => {
    (async () => {
      const font = await new FontFace("Archivo", `url(${staticFile("fonts/Archivo.ttf")})`, { weight: "100 900", stretch: "62% 125%" }).load();
      (document.fonts as unknown as Set<FontFace>).add(font);
      const scene = (await (await fetch(staticFile("scene.json"))).json()) as Scene;
      const imgs: ImageBitmap[] = [];
      for (const n of ["wall", "near", "hero", "source"]) imgs.push(await createImageBitmap(await (await fetch(staticFile(`atlas/${n}.jpg`))).blob()));
      set(new Store(canvas.current!, scene, imgs, F));
      continueRender(h);
    })().catch((e) => { throw e; });
    // The store is built once per page; the format never changes inside one render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return store;
};

const type = (size: number, color: string = C.ink, extra: React.CSSProperties = {}): React.CSSProperties => ({ fontFamily: "Archivo", fontSize: size, fontWeight: 720, fontStretch: "116%", letterSpacing: "-0.045em", lineHeight: 0.96, color, whiteSpace: "nowrap", ...extra });
const at = (x: number, y: number, extra: React.CSSProperties = {}): React.CSSProperties => ({ position: "absolute", left: x, top: y, transform: "translate(-50%, -50%)", ...extra });

/** Words that rise out of a line, one after another; they leave the same way. */
const Rise: React.FC<{ b: number; from: number; to?: number; text: string; size: number; color?: string; step?: number; extra?: React.CSSProperties }> = ({ b, from, to = 999, text, size, color, step = 0.16, extra }) => (
  <div style={{ ...type(size, color, extra), display: "flex", justifyContent: "center", gap: size * 0.23 }}>
    {text.split(" ").map((w, i) => {
      const p = spring(b, from + i * step, 15, 0.82), o = prog(b, to + i * 0.05, to + 0.45 + i * 0.05, (x) => x * x);
      return <span key={i} style={{ display: "inline-block", overflow: "hidden", padding: "0.12em 0.06em 0.16em", margin: "-0.12em -0.06em -0.16em" }}><span style={{ display: "inline-block", transform: `translateY(${(1 - p) * 118 - o * 125}%)` }}>{w}</span></span>;
    })}
  </div>
);

const TYPED: { from: number; per: number; text: string; press: number; dye: string; keep?: number }[] = [
  { from: 10.2, per: 0.155, text: "crimson evening gown", press: 15.75, dye: C.red },
  { from: 26.7, per: 0.15, text: "pinc blazr", press: 29.75, dye: C.pink },
  { from: 41.6, per: 0.17, text: "robe rouge", press: 45.75, dye: C.red },
  { from: 48.4, per: 0.06, text: "vestido rojo", press: 49.2, dye: C.red },
  { from: 51.0, per: 0.07, text: "kleid rot", press: 51.75, dye: C.red },
  { from: 63.4, per: 0.17, text: "in green", press: 65.6, dye: C.green },
  { from: 70.1, per: 0.14, text: "in blue", press: 70.85, dye: C.blue, keep: 3 },
  { from: 75.1, per: 0.14, text: "in pink", press: 75.85, dye: C.pink, keep: 3 },
];

const Icon: React.FC<{ s: number }> = ({ s }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg>;

/** The site's search box, rebuilt large (frontend/src/components/search/SearchField.tsx). */
const Field: React.FC<{ b: number; F: Fmt }> = ({ b, F }) => {
  const l = L(F), { W } = F;
  // in from the gap, up to the top once the search runs, away when the wall comes back
  const runs: [number, number, number, number][] = [[9.3, 15.95, 24.1, l.field.mid], [26.1, 29.95, 38.1, l.field.mid], [40.9, 45.95, 55.2, l.field.mid], [62.3, 65.6, 80, l.photoField]];
  const run = runs.find(([a, , z]) => b >= a && b < z + 0.8);
  if (!run) return null;
  const [a, go, leave, mid] = run, e = spring(b, a, 14, 0.8), up = prog(b, go, go + 0.9, inOut), bye = prog(b, leave, leave + 0.7, (x) => x * x);
  const y = lerp(mid, l.field.top, up) - bye * 330, q = [...TYPED].reverse().find((t) => b >= t.from && t.from >= a), first = !!q && TYPED.find((t) => t.from >= a) === q;
  const keep = q?.keep ?? 0, n = q ? Math.min(q.text.length, keep + Math.floor((b - q.from) / q.per) + 1) : 0, text = q ? q.text.slice(0, n) : "";
  const done = !!q && n >= q.text.length, dyed = q && b >= q.press ? q.dye : first || !q ? C.ink : TYPED[TYPED.indexOf(q) - 1].dye, press = q ? Math.max(0, 1 - Math.abs(b - q.press) / 0.22) : 0;
  const photo = run[0] > 60, thumb = photo && b >= 66.18, caret = (b * BEAT) % 1 < 0.55 || (!!q && !done);
  return (
    <div style={at(W / 2, y, { width: l.field.w, height: l.field.h, boxSizing: "border-box", transform: `translate(-50%, -50%) scale(${lerp(0.86, 1, e)}, ${lerp(0.2, 1, e)})`, opacity: clamp((b - a) / 0.2), background: C.raised, borderRadius: 32, border: `3px solid ${b >= 16 && up > 0 ? "transparent" : "#7d8487"}`, display: "flex", alignItems: "center", padding: "0 17px", boxShadow: up > 0 ? `0 22px 60px rgb(22 24 27 / ${0.26 * up})` : undefined })}>
      {photo && <div style={{ width: lerp(18, l.thumb.w, prog(b, 65.5, 66.2, inOut)), height: l.thumb.h, flex: "none", borderRadius: 12, overflow: "hidden" }}>{thumb && <Img src={staticFile("atlas/source.jpg")} style={{ width: l.thumb.w, height: l.thumb.h, objectFit: "cover", display: "block" }} />}</div>}
      <div style={{ ...type(62, C.ink, { fontWeight: 560, fontStretch: "100%", letterSpacing: "-0.03em", lineHeight: 1.2 }), flex: 1, paddingLeft: 26, display: "flex", alignItems: "center" }}>
        {text.replace(/ $/, "\u00a0")}
        {b < go + 0.5 || (q && !done) ? <span style={{ width: 5, height: 70, marginLeft: 5, background: C.ink, opacity: caret ? 1 : 0 }} /> : null}
      </div>
      <div style={{ flex: "none", height: 110, padding: "0 34px", borderRadius: 22, background: dyed, color: "#fff", display: "flex", alignItems: "center", gap: 14, transform: `scale(${1 - press * 0.1})`, ...type(46, "#fff", { fontWeight: 620, fontStretch: "100%", letterSpacing: "-0.02em" }) }}><Icon s={46} />Search</div>
    </div>
  );
};

/** What the engine understood, as the site shows it (QueryReading.tsx). */
const Reading: React.FC<{ b: number; F: Fmt; from: number; to: number; children: React.ReactNode[] }> = ({ b, F, from, to, children }) => {
  if (b < from || b > to + 0.8) return null;
  const x = prog(b, to, to + 0.7, (v) => v * v);
  return (
    <div style={at(F.W / 2, L(F).field.top + 148 - x * 330, { display: "flex", gap: 18 })}>
      {children.map((c, i) => { const p = spring(b, from + i * 0.18, 15, 0.7); return <div key={i} style={{ ...type(48, C.ink, { fontWeight: 600, fontStretch: "100%", letterSpacing: "-0.025em", lineHeight: 1.1 }), background: C.raised, borderRadius: 99, padding: "14px 34px 17px", display: "flex", alignItems: "center", gap: 18, transform: `scale(${p})`, boxShadow: "0 14px 40px rgb(22 24 27 / 0.2)" }}>{c}</div>; })}
    </div>
  );
};
const Dot: React.FC<{ c: string }> = ({ c }) => <span style={{ width: 38, height: 38, borderRadius: 99, background: c }} />;

const Cursor: React.FC<{ x: number; y: number; press: number }> = ({ x, y, press }) => (
  <svg style={{ position: "absolute", left: x, top: y, transform: `scale(${1 - press * 0.16})`, transformOrigin: "0 0", filter: "drop-shadow(0 6px 12px rgb(0 0 0 / .45))" }} width={76} height={76} viewBox="0 0 24 24"><path d="M3 2l7.5 19 2.7-7.6L21 10.6z" fill="#fff" stroke={C.ink} strokeWidth={1.3} strokeLinejoin="round" /></svg>
);

export const Film: React.FC<{ audio?: boolean }> = ({ audio = true }) => {
  const f = useCurrentFrame(), { width: W, height: H, fps } = useVideoConfig(), F: Fmt = { W, H, V: H > W }, { V } = F, l = L(F), b = f / fps / BEAT;
  const canvas = useRef<HTMLCanvasElement>(null), store = useStore(canvas, F);
  useLayoutEffect(() => { store?.draw(b, 1 / fps / BEAT); }, [store, b, fps]);
  const g = gap(b, F), band: React.CSSProperties = { position: "absolute", left: 0, width: W, top: H / 2 - g + 6, height: Math.max(0, 2 * g - 12), overflow: "hidden" };
  const inBand = (y: number) => y - (H / 2 - g + 6), head = V ? 182 : 170;
  const back = b > 81 && b < 88, bg = (V ? 250 : 240) * Math.min(prog(b, 80, 81.6, soft), 1 - prog(b, 86.9, 87.6, soft)), backY = V ? 364 : 402;
  const click = Math.max(0, 1 - Math.abs(b - 113) / 0.25), cta = V ? { y: 1034, w: 470, h: 128 } : { y: 774, w: 440, h: 118 }, cur = prog(b, 111, 112.7, inOut);
  const big = V ? 284 : 280;
  return (
    <AbsoluteFill style={{ background: C.paper, overflow: "hidden" }}>
      <canvas ref={canvas} width={W} height={H} style={{ position: "absolute", inset: 0 }} />
      {store && b < 16.7 && (
        <div style={band}>
          {b > 0.6 && b < 4.75 && <div style={at(W / 2, inBand(H / 2), { textAlign: "center" })}><Rise b={b} from={0.8} text="29,971" size={big} extra={{ letterSpacing: "-0.06em" }} /><Rise b={b} from={1.05} text="products." size={big * 0.68} /></div>}
          {b >= 4.75 && b < 8.4 && <div style={at(W / 2, inBand(H / 2))}><Rise b={b} from={4.85} text="You want one." size={V ? 134 : 200} /></div>}
          {b >= 8.4 && <div style={at(W / 2, inBand(l.headMid) )}><Rise b={b} from={8.45} to={15.6} text="Say it." size={head * 1.15} /></div>}
        </div>
      )}
      {store && b >= 25.15 && b < 30.6 && <div style={band}><div style={at(W / 2, inBand(l.headMid) )}><Rise b={b} from={25.25} to={29.6} text="Misspell it." size={V ? 176 : 190} /></div></div>}
      {store && b >= 39.55 && b < 46.6 && <div style={band}><div style={at(W / 2, inBand(l.headMid) )}><Rise b={b} from={39.65} to={45.6} text="Say it in French." size={V ? 116 : 180} /></div></div>}
      {b >= 58.3 && b < 61.6 && (V ? <div style={at(W / 2 - 60, 990)}><Rise b={b} from={58.4} to={61} text="Show it." size={204} /></div>
        : <><div style={at(236, H / 2)}><Rise b={b} from={58.4} to={61} text="Show" size={140} /></div><div style={at(W - 236, H / 2)}><Rise b={b} from={58.6} to={61} text="it." size={140} /></div></>)}
      {b >= 61.5 && b < 66.2 && <div style={at(W / 2, l.photoHead )}><Rise b={b} from={61.7} to={65.45} text="Change it." size={V ? 176 : 170} /></div>}
      <Reading b={b} F={F} from={18.6} to={24.1}>{[<><Dot c={C.red} />red</>, "dresses"]}</Reading>
      <Reading b={b} F={F} from={30.9} to={38.1}>{[<span>Read as <b style={{ fontWeight: 760 }}>pink blazer</b></span>]}</Reading>
      <Reading b={b} F={F} from={47.4} to={51.9}>{[<><Dot c={C.red} />red</>, "dresses"]}</Reading>
      {b > 52.5 && b < 56 && <div style={at(W / 2, V ? 330 : 292)}><Rise b={b} from={52.7} to={55.1} text="Same dresses." size={V ? 120 : 112} color="#fff" /></div>}
      {[[17.4, 23.9], [31.4, 37.9], [47.6, 55], [67.4, 79.7]].map(([x, y]) => b > x && b < y + 0.8 && <div key={x} style={at(W / 2, V ? 1300 : 1022)}><Rise b={b} from={x} to={y} text="Interlace" size={60} color="#fff" /></div>)}
      <Reading b={b} F={F} from={67} to={80}>{[<><Dot c={b < 70.95 ? C.green : b < 75.95 ? C.blue : C.pink} />{b < 70.95 ? "green" : b < 75.95 ? "blue" : "pink"}</>, <span>knitwear <span style={{ fontWeight: 450, color: C.ink2 }}>from your photo</span></span>]}</Reading>
      {store && <Field b={b} F={F} />}
      {back && <div style={{ position: "absolute", left: 0, width: W, top: backY - bg, height: bg, overflow: "hidden", background: C.pink }}><div style={at(W / 2, bg - (V ? 125 : 120))}><Rise b={b} from={81.9} text="Now step back." size={V ? 118 : 172} color="#fff" /></div></div>}
      {V && b > 92 && b < 101.8 && (() => { const p = spring(b, 92.6, 9, 0.9), x = prog(b, 101, 101.6, (v) => v * v); return <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 330, background: C.pink, transform: `translateY(${(1 - p + x) * 103}%)`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14 }}><Rise b={b} from={93} text="5,041 products." size={118} color="#fff" /><Rise b={b} from={93.3} text="One picture." size={118} color="#fff" /></div>; })()}
      {!V && b > 95 && b < 101.7 && <><div style={at(268, H / 2, { textAlign: "center" })}><Rise b={b} from={95.2} to={101} text="5,041" size={158} /><div style={{ height: 12 }} /><Rise b={b} from={95.35} to={101} text="products." size={102} /></div><div style={at(W - 268, H / 2)}><Rise b={b} from={95.6} to={101} text="One" size={158} /><div style={{ height: 12 }} /><Rise b={b} from={95.75} to={101} text="picture." size={112} /></div></>}
      {b > 104 && (
        <>
          <div style={at(W / 2, V ? 690 : 505)}><Rise b={b} from={104.2} text="Interlace" size={V ? 206 : 178} color={C.raised} extra={{ letterSpacing: "-0.05em" }} /></div>
          <div style={at(W / 2, V ? 868 : 638, { display: "flex", flexDirection: "column", gap: 8 })}>{(V ? ["Find clothes with words,", "a photo, or both."] : ["Find clothes with words, a photo, or both."]).map((t, i) => <Rise key={t} b={b} from={105 + i * 0.35} step={0.06} text={t} size={62} color="#c9cecc" extra={{ fontWeight: 520, fontStretch: "104%", letterSpacing: "-0.025em", lineHeight: 1.12 }} />)}</div>
          <div style={at(W / 2, cta.y, { width: cta.w, height: cta.h, borderRadius: 99, background: C.logo, transform: `translate(-50%, -50%) scale(${spring(b, 106, 13, 0.7) * (1 - click * 0.07)})`, display: "flex", alignItems: "center", justifyContent: "center" })}><span style={type(64, "#fff", { fontWeight: 660, fontStretch: "106%", letterSpacing: "-0.03em" })}>Try it live</span></div>
          <div style={at(W / 2, V ? 1168 : 886)}><Rise b={b} from={106.4} text="interlace-fashion.vercel.app" size={V ? 74 : 68} color={C.raised} extra={{ fontWeight: 600, fontStretch: "104%", letterSpacing: "-0.025em" }} /></div>
          <div style={at(W / 2, V ? 1278 : 1004, { opacity: prog(b, 107, 108.5) })}><span style={type(42, "#aab0b3", { fontWeight: 480, fontStretch: "100%", letterSpacing: "-0.01em" })}>Student project. Not affiliated with ASOS.</span></div>
          {b > 111 && b < 118 && <div style={{ opacity: 1 - prog(b, 116.6, 117.6) }}><Cursor x={lerp(W * 0.86, W / 2 + cta.w * 0.27, cur)} y={lerp(H * 1.02, cta.y + 12, cur)} press={click} /></div>}
        </>
      )}
      {audio && <Audio src={staticFile("audio/film.wav")} />}
    </AbsoluteFill>
  );
};
