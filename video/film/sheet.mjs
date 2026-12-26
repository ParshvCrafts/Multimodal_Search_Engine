// Contact sheet of chosen beats without rendering the film:
//   node sheet.mjs Film45 out/sheet.jpg 6 0.4 1.5 5.9 9 ...   (columns, scale, then beats)
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import { execFileSync } from "node:child_process";
import fs from "node:fs"; import path from "node:path"; import story from "./src/story.json" with { type: "json" };
const [id, out, cols, scale, ...beats] = process.argv.slice(2);
const dir = out + ".frames"; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") }), chromiumOptions = { gl: "angle" }, timeoutInMilliseconds = 120000;
const inputProps = { audio: false }, composition = await selectComposition({ serveUrl, id, inputProps, chromiumOptions, timeoutInMilliseconds });
const n = 2, browsers = await Promise.all(Array.from({ length: n }, () => openBrowser("chrome", { chromiumOptions })));
await Promise.all(browsers.map(async (puppeteerInstance, w) => {
  for (let i = w; i < beats.length; i += n) await renderStill({ serveUrl, composition, inputProps, puppeteerInstance, chromiumOptions, timeoutInMilliseconds, imageFormat: "jpeg", scale: 1, jpegQuality: 92,
    frame: Math.min(composition.durationInFrames - 1, Math.round((beats[i] * 60 / story.bpm) * composition.fps)), output: `${dir}/${String(i).padStart(3, "0")}.jpg` });
  await puppeteerInstance.close({ silent: true });
}));
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", `${dir}/%03d.jpg`, "-vf", `scale=iw*${scale}:-2:flags=lanczos,tile=${cols}x${Math.ceil(beats.length / cols)}:padding=6:color=magenta`, "-frames:v", "1", "-q:v", "3", out]);
fs.rmSync(dir, { recursive: true, force: true });
