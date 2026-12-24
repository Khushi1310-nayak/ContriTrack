import { execFileSync } from "child_process";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const ffprobePath = require("@ffprobe-installer/ffprobe").path;

const file = process.argv[2] || "marketing/contritrack-launch-60s.mp4";
const out = execFileSync(ffprobePath, [
  "-v", "quiet",
  "-select_streams", "v:0",
  "-show_entries", "frame=pts_time",
  "-of", "csv=p=0",
  file,
], { encoding: "utf8", maxBuffer: 1024 * 1024 * 64 });

const times = out.split(/\r?\n/).map((s) => parseFloat(s)).filter((n) => !Number.isNaN(n)).sort((a, b) => a - b);
const diffs = [];
for (let i = 1; i < times.length; i++) diffs.push(times[i] - times[i - 1]);
const gaps = diffs.map((d, i) => ({ at: times[i], gapMs: Math.round(d * 1000) })).filter((g) => g.gapMs > 50);

console.log({
  file,
  frames: times.length,
  durationSec: times.length ? (times[times.length - 1] - times[0]).toFixed(2) : 0,
  avgFps: times.length > 1 ? (diffs.length / (times[times.length - 1] - times[0])).toFixed(2) : 0,
  maxGapMs: diffs.length ? Math.round(Math.max(...diffs) * 1000) : 0,
  gapsOver50ms: gaps.length,
  gapLocations: gaps.slice(0, 10),
});
