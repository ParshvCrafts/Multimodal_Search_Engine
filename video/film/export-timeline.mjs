// src/story.json (beats) -> out/film.timeline.json (seconds) for qa_media.py, and the reading-time gate:
// every text must be fully visible for at least 0.3 s + words / 5 per second.
import fs from "node:fs";
const d = JSON.parse(fs.readFileSync("src/story.json", "utf8")), s = (b) => +((b * 60) / d.bpm).toFixed(3);
const scenes = d.scenes.map((x) => ({ id: x.id, start: s(x.b[0]), end: s(x.b[1]), holds: x.reads.map(([, a, b]) => [s(a), s(b)]) }));
const texts = d.scenes.flatMap((x) => x.reads.map(([text, a, b]) => ({ text, from: s(a), to: s(b), role: x.id === "wall" ? "hook" : x.id === "end" ? "cta" : null })));
fs.mkdirSync("out", { recursive: true });
fs.writeFileSync("out/film.timeline.json", JSON.stringify({ meta: { fps: 60, dur: s(d.beats), clock: "music", loop: false }, scenes, texts, cuts: scenes.slice(1).map((x) => x.start) }, null, 2));
let bad = 0;
for (const t of texts) { const need = 0.3 + t.text.split(/\s+/).length / 5, has = t.to - t.from, ok = has >= need; bad += !ok; console.log(ok ? "ok  " : "SHORT", has.toFixed(1), "s of", need.toFixed(1), "|", t.text); }
process.exitCode = bad ? 1 : 0;
