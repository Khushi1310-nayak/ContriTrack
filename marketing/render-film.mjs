import { chromium } from "@playwright/test";
import fs from "fs";
import path from "path";

// Records the 30s animated film (marketing/contritrack-film.html) as video.
const dir = path.resolve("marketing/video-raw");
fs.mkdirSync(dir, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1920, height: 1080 },
  recordVideo: { dir, size: { width: 1920, height: 1080 } },
});
const page = await context.newPage();
const fileUrl = "file:///" + path.resolve("marketing/contritrack-film.html").replace(/\\/g, "/");
await page.goto(fileUrl);
await page.waitForTimeout(31500);
const videoPath = await page.video().path();
await context.close();
await browser.close();

const out = path.resolve("marketing/contritrack-promo-yt.webm");
fs.copyFileSync(videoPath, out);
console.log("recorded:", out, fs.statSync(out).size, "bytes");
