import { project, inside, next } from "./paths.mjs";
import { run, ffmpeg, probe, fileAt, write } from "./media.mjs";
const [name, src, limit = "0.55"] = process.argv.slice(2);
const root = project(name),
  file = fileAt(root, src);
const seconds = Number(limit);
if (!(seconds >= 0.15 && seconds <= 30))
  throw Error("Порог паузы от 0.15 до 30 секунд");
const info = probe(file);
if (!info.streams.some((x) => x.codec_type === "audio"))
  throw Error("В файле нет звука");
const duration = Number(info.format.duration);
if (!Number.isFinite(duration)) throw Error("Неизвестная длительность");
const raw = run(
  ffmpeg,
  [
    "-nostdin",
    "-v",
    "error",
    "-i",
    file,
    "-map",
    "0:a:0",
    "-af",
    "silencedetect=n=-35dB:d=" + seconds + ",ametadata=mode=print:file=-",
    "-f",
    "null",
    "-",
  ],
  { maxBuffer: 32 * 1024 * 1024 },
);
const pauses = [];
let start;
for (const [, key, value] of raw.matchAll(
  /lavfi\.silence_(start|end)=([\d.e+-]+)/g,
)) {
  if (key === "start") start = Number(value);
  else if (start !== undefined) {
    pauses.push({ start, end: Number(value) });
    start = undefined;
  }
}
if (start !== undefined) pauses.push({ start, end: duration });
const out = next(inside(root, "03-analysis", true), "pauses", ".json");
write(out, {
  src,
  duration,
  thresholdDb: -35,
  minimumSeconds: seconds,
  pauses,
});
console.log(out, pauses.length);
