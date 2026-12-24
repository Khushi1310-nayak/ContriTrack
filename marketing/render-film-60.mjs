import { chromium } from "@playwright/test";
import fs from "fs";
import path from "path";

// Records the 60s animated film (marketing/contritrack-film-60.html) as video.
const dir = path.resolve("marketing/video-raw-60");
fs.mkdirSync(dir, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1920, height: 1080 },
  recordVideo: { dir, size: { width: 1920, height: 1080 } },
});
const page = await context.newPage();
const fileUrl = "file:///" + path.resolve("marketing/contritrack-film-60.html").replace(/\\/g, "/");
await page.goto(fileUrl);
await page.waitForTimeout(61500);
const videoPath = await page.video().path();
await context.close();
await browser.close();

const out = path.resolve("marketing/contritrack-launch-60s.webm");
fs.copyFileSync(videoPath, out);
console.log("recorded:", out, fs.statSync(out).size, "bytes");
