import { execFileSync } from "node:child_process";
import * as fs from "node:fs";
import path from "node:path";
import { homedir } from "node:os";
import { createRequire } from "node:module";
import { inside, next } from "./paths.mjs";
const require = createRequire(import.meta.url);
// Portable Dot/Linux build: prefer an explicitly configured or installed binary.
function optionalBinary(name, field) {
  try {
    const value = require(name);
    return field ? value[field] : value;
  } catch {
    return undefined;
  }
}
function binary(name, candidate, override) {
  const paths = [override, candidate, ...String(process.env.PATH || "").split(path.delimiter).map((dir) => path.join(dir, name))];
  for (const p of paths) {
    if (typeof p !== "string" || !p) continue;
    try {
      fs.accessSync(p, fs.constants.X_OK);
      return p;
    } catch { /* try next candidate */ }
  }
  throw Error("Нет исполняемого файла: " + name);
}
export const ffmpeg = binary("ffmpeg", optionalBinary("ffmpeg-static"), process.env.FFMPEG_PATH);
export const ffprobe = binary("ffprobe", optionalBinary("@ffprobe-installer/ffprobe", "path"), process.env.FFPROBE_PATH);
export const read = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
export const write = (file, value) =>
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + "\n", { flag: "wx" });
export const run = (cmd, args, opts = {}) =>
  execFileSync(cmd, args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    ...opts,
  });
export const probe = (file) =>
  JSON.parse(
    run(ffprobe, [
      "-v",
      "error",
      "-show_streams",
      "-show_format",
      "-of",
      "json",
      file,
    ]),
  );
export const encode = (args) =>
  run(ffmpeg, ["-nostdin", "-v", "error", "-n", ...args]);
export const model = path.join(homedir(), ".cache/whisper/base.pt");
export function fileAt(root, file) {
  const p = inside(root, file);
  if (!fs.statSync(p, { throwIfNoEntry: false })?.isFile())
    throw Error("Нет файла: " + file);
  return p;
}
export function category(file) {
  const ext = path.extname(file).toLowerCase().slice(1);
  if (/^(mp4|mov|webm|mkv|avi|m4v|mts|mxf)$/.test(ext)) return "video";
  if (/^(wav|mp3|aac|aif|aiff|m4a|ogg|flac|opus)$/.test(ext)) return "audio";
  if (/^(png|jpe?g|gif|webp|heic|avif|tiff?|bmp)$/.test(ext)) return "images";
  throw Error("Неизвестный формат: " + file);
}
export function importMedia(root, args) {
  const ref = args[0] === "--reference";
  if (ref) args.shift();
  if (!args.length) throw Error("Укажите файл или папку");
  const items = [];
  function walk(file, sub = "") {
    const st = fs.lstatSync(file);
    if (st.isSymbolicLink()) throw Error("Ссылка: " + file);
    if (st.isDirectory()) {
      for (const f of fs.readdirSync(file).filter((x) => !x.startsWith(".")))
        walk(path.join(file, f), path.join(sub, f));
    } else if (st.isFile()) {
      const dest = path.join(
        ref ? "02-references" : "01-originals/" + category(file),
        sub || path.basename(file),
      );
      const out = inside(root, dest);
      if (fs.existsSync(out) || items.some((x) => x.out === out))
        throw Error("Уже существует: " + dest);
      items.push({ file, dest, out });
    }
  }
  args.forEach((a) => walk(path.resolve(a)));
  if (!items.length) throw Error("Нет материалов");
  for (const { file, dest, out } of items) {
    inside(root, path.dirname(dest), true);
    fs.copyFileSync(
      file,
      out,
      fs.constants.COPYFILE_EXCL | fs.constants.COPYFILE_FICLONE,
    );
    console.log(dest);
  }
}
export function sound(root, file, bed) {
  const input = fileAt(root, file);
  const out = next(inside(root, "05-assets/audio", true), "mix", ".wav");
  const filters = "highpass=f=75,acompressor=threshold=0.1:ratio=2";
  const norm = "loudnorm=I=-16:TP=-1.5:LRA=11";
  const mix = bed
    ? [
        "-i",
        fileAt(root, bed),
        "-filter_complex",
        "[0:a]" +
          filters +
          "[voice];[1:a]volume=0.16[bed];[voice][bed]amix=inputs=2:duration=first:normalize=0," +
          norm,
      ]
    : ["-af", filters + "," + norm];
  encode(["-i", input, ...mix, "-vn", "-ar", "48000", "-ac", "2", out]);
  return path.relative(root, out);
}
export function captions(root, file, lang = "ru") {
  const input = fileAt(root, file);
  fileAt(".", ".venv/bin/whisper");
  if (!fs.existsSync(model)) throw Error("Нет локальной модели " + model);
  const out = next(inside(root, "07-captions", true), "transcript");
  fs.mkdirSync(out);
  run(
    ".venv/bin/whisper",
    [
      input,
      "--model",
      model,
      "--language",
      lang,
      "--word_timestamps",
      "True",
      "--fp16",
      "False",
      "--output_dir",
      out,
      "--verbose",
      "False",
    ],
    {
      env: {
        ...process.env,
        PATH: path.dirname(ffmpeg) + ":" + process.env.PATH,
      },
      stdio: "inherit",
    },
  );
  const stem = path.parse(input).name;
  const words = read(fileAt(out, stem + ".json"))
    .segments.flatMap((s) => s.words ?? [])
    .map((w) => ({
      text: w.word.trim(),
      startMs: Math.round(w.start * 1000),
      endMs: Math.round(w.end * 1000),
      timestampMs: null,
      confidence: w.probability ?? null,
    }))
    .filter((w) => w.text && w.endMs > w.startMs);
  fileAt(out, stem + ".srt");
  const result = path.join(out, "words.json");
  const output = fs.existsSync(result)
    ? path.join(out, "remotion-words.json")
    : result;
  write(output, words);
  if (!words.length) console.warn("Речь не обнаружена");
  return path.relative(root, output);
}
