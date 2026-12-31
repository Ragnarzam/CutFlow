import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join, resolve } from "node:path";
import {ffmpeg as ffmpegPath, ffprobe} from "./media.mjs";

import { reserveFolder } from "./paths.mjs";

const input = process.argv[2];
if (!input) {
  console.error(
    "Usage: npm run analyze:reference -- path/to/reference.mp4 [output-directory]",
  );
  process.exit(1);
}
const source = resolve(input);
if (!existsSync(source)) {
  console.error(`File not found: ${source}`);
  process.exit(1);
}
const output = resolve(
  process.argv[3] ??
    join(dirname(source), `${basename(source, extname(source))}-analysis`),
);
const frames = join(output, "frames");

const metadata = JSON.parse(
  execFileSync(
    ffprobe,
    [
      "-v",
      "quiet",
      "-print_format",
      "json",
      "-show_format",
      "-show_streams",
      source,
    ],
    { encoding: "utf8" },
  ),
);
if (
  !metadata.streams.some(
    (s: { codec_type: string }) => s.codec_type === "video",
  )
)
  throw Error("Нет видео");
reserveFolder(output);
mkdirSync(frames);
const duration = Number(metadata.format?.duration ?? 0);
execFileSync(
  ffmpegPath as string,
  [
    "-n",
    "-i",
    source,
    "-vf",
    "fps=2,scale=540:-2",
    join(frames, "frame-%04d.jpg"),
  ],
  { stdio: "ignore" },
);
execFileSync(
  ffmpegPath as string,
  [
    "-n",
    "-i",
    source,
    "-vf",
    "fps=2,scale=270:-2,tile=4x4",
    "-frames:v",
    "1",
    join(output, "contact-sheet.jpg"),
  ],
  { stdio: "ignore" },
);
writeFileSync(
  join(output, "reference-metadata.json"),
  JSON.stringify(metadata, null, 2) + "\n",
);
writeFileSync(
  join(output, "motion-plan.json"),
  JSON.stringify(
    {
      source,
      durationSeconds: duration,
      samplingFps: 2,
      framesDirectory: frames,
      scenes: [],
      instructions: [
        "Record scene boundaries",
        "Measure title and object keyframes",
        "Describe easing and transition type",
        "Rebuild the motion in Remotion or HyperFrames",
      ],
    },
    null,
    2,
  ) + "\n",
);
console.log(
  JSON.stringify(
    { output, durationSeconds: duration, framesDirectory: frames },
    null,
    2,
  ),
);
