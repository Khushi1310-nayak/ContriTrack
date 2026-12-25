import { execFileSync, execFile } from "child_process";
import { promisify } from "util";
import { createRequire } from "module";

const execFileP = promisify(execFile);
const require = createRequire(import.meta.url);
const ffmpegPath = require("ffmpeg-static");
const ffprobePath = require("ffprobe-static").path;

function duration(file) {
  const out = execFileSync(
    ffprobePath,
    ["-v", "quiet", "-show_entries", "format=duration", "-of", "csv=p=0", file],
    { encoding: "utf8" }
  );
  return parseFloat(out.trim());
}

// Scene start times (seconds) and window lengths from the film timeline.
const SCENES = [
  { clip: "clip1.mp3", at: 0, window: 5 },
  { clip: "clip2.mp3", at: 5, window: 8 },
  { clip: "clip3.mp3", at: 13, window: 7 },
  { clip: "clip4.mp3", at: 20, window: 9 },
  { clip: "clip5.mp3", at: 29, window: 9 },
  { clip: "clip6.mp3", at: 38, window: 9 },
  { clip: "clip7.mp3", at: 47, window: 7 },
  { clip: "clip8.mp3", at: 54, window: 6 },
];

const VIDEO = "marketing/contritrack-launch-60s.mp4";
const SONG = "marketing/voice/atlasaudio-technology-636759.mp3";
const OUT = "marketing/contritrack-launch-60s-final.mp4";

// Plan each clip: trim silence (~0.4s total), speed up only if needed to fit
// its window (capped at 1.35x), delay to avoid overlap with the previous clip.
let prevEnd = -1;
const plan = SCENES.map((s, i) => {
  const raw = duration(`marketing/voice/${s.clip}`);
  const trimmed = Math.max(0.5, raw - 0.4);
  const target = s.window - 0.4;
  const atempo = Math.min(1.35, Math.max(1, trimmed / target));
  const effective = trimmed / atempo;
  const start = Math.max(s.at, prevEnd + 0.25);
  prevEnd = start + effective;
  console.log(
    `${s.clip}: raw ${raw.toFixed(1)}s -> atempo ${atempo.toFixed(2)} -> ${effective.toFixed(1)}s @ ${start.toFixed(1)}s (scene ${s.at}s)`
  );
  return { ...s, atempo, start, inputIndex: i + 2 };
});

// Build the filter graph.
const voiceChains = plan
  .map((p, i) => {
    const chain = [
      `silenceremove=start_threshold=-50dB:start_silence=0.08`,
      `areverse`,
      `silenceremove=start_threshold=-50dB:start_silence=0.08`,
      `areverse`,
      ...(p.atempo > 1.01 ? [`atempo=${p.atempo.toFixed(3)}`] : []),
      `adelay=${Math.round(p.start * 1000)}|${Math.round(p.start * 1000)}`,
    ].join(",");
    return `[${p.inputIndex}:a]${chain}[v${i}]`;
  })
  .join(";\n");

const voiceInputs = plan.map((_, i) => `[v${i}]`).join("");
const filter = [
  voiceChains,
  `${voiceInputs}amix=inputs=${plan.length}:normalize=0:duration=longest[vmix]`,
  // Music: trim to film length, fade in, split for sidechain ducking
  `[1:a]atrim=0:60,asetpts=PTS-STARTPTS,afade=t=in:st=0:d=1,volume=0.2[mus]`,
  `[vmix]asplit=2[vMain][vSc]`,
  `[mus][vSc]sidechaincompress=threshold=0.05:ratio=6:attack=150:release=800[ducked]`,
  `[vMain][ducked]amix=inputs=2:normalize=0:weights='1 1'[mix]`,
  `[mix]loudnorm=I=-14:TP=-1:LRA=11,atrim=0:60,afade=t=out:st=56:d=4,aresample=48000,aformat=channel_layouts=stereo[aout]`,
].join(";\n");

const args = ["-y", "-i", VIDEO, "-i", SONG];
for (const p of plan) args.push("-i", `marketing/voice/${p.clip}`);
args.push(
  "-filter_complex", filter,
  "-map", "0:v",
  "-map", "[aout]",
  "-c:v", "copy",
  "-c:a", "aac",
  "-b:a", "192k",
  "-movflags", "+faststart",
  OUT
);

console.log("rendering final mix:", OUT);
const { stderr } = await execFileP(ffmpegPath, args, { maxBuffer: 1024 * 1024 * 64 });
const tail = stderr.split(/\r?\n/).filter((l) => l.includes("time=")).slice(-1)[0];
console.log("ffmpeg:", tail || "done");
console.log("final duration:", duration(OUT).toFixed(2) + "s");
