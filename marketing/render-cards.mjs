import { chromium } from "@playwright/test";
import path from "path";

const variants = [
  { name: "launch-card-x-linkedin.png", w: 1200, h: 630 },
  { name: "launch-card-square.png", w: 1080, h: 1080 },
];

const fileUrl = "file:///" + path.resolve("marketing/launch-card.html").replace(/\\/g, "/");
const browser = await chromium.launch();

for (const v of variants) {
  const page = await browser.newPage({ viewport: { width: v.w, height: v.h } });
  await page.goto(`${fileUrl}?w=${v.w}&h=${v.h}`);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `marketing/${v.name}` });
  await page.close();
  console.log(`rendered marketing/${v.name} (${v.w}x${v.h})`);
}

await browser.close();
