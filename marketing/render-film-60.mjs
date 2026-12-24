import { chromium } from "@playwright/test";
import fs from "fs";
import path from "path";
import { execFile } from "child_process";
import { promisify } from "util";
import { createRequire } from "module";

const execFileP = promisify(execFile);
const require = createRequire(import.meta.url);
const ffmpegPath = require("@ffmpeg-installer/ffmpeg").path;

const FRAMES_DIR = path.resolve("marketing/frames-60");
fs.rmSync(FRAMES_DIR, { recursive: true, force: true });
fs.mkdirSync(FRAMES_DIR, { recursive: true });

const FPS = 30;
const DURATION_MS = 60000;
const totalFrames = Math.floor((DURATION_MS / 1000) * FPS);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const fileUrl =
  "file:///" + path.resolve("marketing/contritrack-film-60.html").replace(/\\/g, "/") + "?scrub=1";
await page.goto(fileUrl);
await page.waitForTimeout(800);

const started = Date.now();
for (let i = 0; i < totalFrames; i++) {
  const t = Math.round((i * 1000) / FPS);
  await page.evaluate((ms) => window.__seek(ms), t);
  const name = `f${String(i).padStart(4, "0")}.jpg`;
  await page.screenshot({ path: path.join(FRAMES_DIR, name), type: "jpeg", quality: 90 });
  if (i % 300 === 0) {
    console.log(`frame ${i}/${totalFrames} (${((Date.now() - started) / 1000).toFixed(1)}s elapsed)`);
  }
}
await browser.close();

const out = path.resolve("marketing/contritrack-launch-60s.mp4");
const args = [
  "-y",
  "-framerate", String(FPS),
  "-start_number", "0",
  "-i", path.join(FRAMES_DIR, "f%04d.jpg"),
  "-c:v", "libx264",
  "-pix_fmt", "yuv420p",
  "-preset", "medium",
  "-crf", "18",
  "-movflags", "+faststart",
  out,
];
try {
  await execFileP(ffmpegPath, args, { maxBuffer: 1024 * 1024 * 64 });
} catch (err) {
  console.log("libx264 failed, retrying with mpeg4 codec:", String(err.stderr || err).slice(-400));
  const fallback = args.slice();
  fallback[fallback.indexOf("libx264")] = "mpeg4";
  fallback[fallback.indexOf("medium") - 1] = "-q:v";
  fallback.splice(fallback.indexOf("medium"), 1, "3");
  await execFileP(ffmpegPath, fallback, { maxBuffer: 1024 * 1024 * 64 });
}
console.log("encoded:", out, fs.statSync(out).size, "bytes");
