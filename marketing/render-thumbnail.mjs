import { chromium } from "@playwright/test";
import fs from "fs";
import path from "path";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
const fileUrl = "file:///" + path.resolve("marketing/thumbnail-1200x630.html").replace(/\\/g, "/");
await page.goto(fileUrl);
await page.waitForTimeout(600);
const out = path.resolve("marketing/thumbnail-1200x630.png");
await page.screenshot({ path: out });
await browser.close();
console.log("rendered:", out, fs.statSync(out).size, "bytes");
