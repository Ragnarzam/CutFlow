import * as fs from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { inside, next } from "./paths.mjs";
import { category, encode, fileAt, probe, read, run, write } from "./media.mjs";
const positive = (n) => Number.isSafeInteger(n) && n > 0;
const preset = (group, key) => {
  const all = read("library/" + group + "/presets.json");
  if (!Object.hasOwn(all, key)) throw Error("Нет пресета " + group + "/" + key);
  return all[key];
};
export function plan(root, t, id = t.composition) {
  if (!t.scenes?.length) throw Error("Пустой таймлайн");
  if (
    t.project !== path.basename(root) ||
    ![t.width, t.height, t.fps].every(positive) ||
    t.width % 2 ||
    t.height % 2
  )
    throw Error("Проверьте project, width, height, fps");
  const media = new Map();
  function add(src, local = src) {
    media.set(src, inside(root, local));
  }
  let props,
    frames,
    audio = false;
  const effects = new Map();
  if (id === "CutFlowTimeline" && t.composition === id) {
    const style = read(fileAt("library/styles", t.style + "/style.json"));
    const palette = read(fileAt(".", style.palette));
    const scenes = t.scenes.map((s) => {
      if (!positive(s.frames) || !positive((s.trim ?? 0) + 1))
        throw Error("Проверьте frames и trim");
      let image = false,
        sound;
      if (s.src) {
        add(s.src);
        image = category(s.src) === "images";
        if (category(s.src) === "audio") throw Error("Укажите аудио в audio");
      }
      if (s.sfx) {
        sound = "__effects/" + s.sfx + ".wav";
        effects.set(sound, preset("sfx", s.sfx));
      }
      return {
        title: s.title,
        label: s.label,
        src: s.src,
        trim: s.trim,
        muted: s.muted,
        frames: s.frames,
        transition: s.transition,
        enter: preset("transitions", s.transition ?? "cut"),
        image,
        sound,
      };
    });
    if (t.audio) add(t.audio);
    audio = !!t.audio || effects.size > 0;
    props = {
      scenes,
      width: t.width,
      height: t.height,
      fps: t.fps,
      font: style.typography.heading,
      palette,
      audio: t.audio,
      words: t.captions ? read(fileAt(root, t.captions)) : [],
      captionCss: preset("captions", t.captionStyle ?? "classic"),
    };
    frames = scenes.reduce((n, s) => n + s.frames, 0);
  } else {
    if (
      !/^[a-zA-Z0-9-]+$/.test(id || "") ||
      !Object.hasOwn(t.variants ?? {}, id)
    )
      throw Error("Неизвестная композиция " + id);
    const variant = t.variants[id];
    frames = variant.frames;
    if (!positive(frames)) throw Error("Нет длительности");
    for (const src of variant.assets) {
      if (!src.startsWith(t.project + "/")) throw Error("Чужой ресурс " + src);
      add(src, "05-assets/" + src.slice(t.project.length + 1));
    }
    props = t.props ? read(fileAt(root, t.props)) : {};
    audio = variant.audio ?? false;
  }
  const missing = [...media.values()]
    .filter((p) => !fs.statSync(p, { throwIfNoEntry: false })?.isFile())
    .map((p) => path.relative(root, p));
  return { id, frames, props, media, effects, missing, audio };
}
export function render(root, t, id, preview) {
  const job = plan(root, t, id);
  if (job.missing.length)
    throw Error("Отсутствуют файлы:\n" + job.missing.join("\n"));
  const stage = fs.mkdtempSync(path.join(tmpdir(), "cutflow-"));
  try {
    const pub = inside(stage, "public", true);
    for (const [src, file] of job.media) {
      const info = probe(file);
      const kind = category(file);
      const stream = info.streams.find(
        (x) => x.codec_type === (kind === "audio" ? "audio" : "video"),
      );
      if (!stream) throw Error("Неверный поток " + src);
      if (kind === "video" && job.id === "CutFlowTimeline") {
        for (const shot of job.props.scenes.filter((s) => s.src === src)) {
          if (
            (shot.trim ?? 0) + shot.frames >
            Math.ceil(Number(stream.duration ?? info.format.duration) * t.fps)
          )
            throw Error("Клип слишком короткий: " + src);
          if (!shot.muted && info.streams.some((x) => x.codec_type === "audio"))
            job.audio = true;
        }
      }
      const target = inside(pub, src);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(
        file,
        target,
        fs.constants.COPYFILE_EXCL | fs.constants.COPYFILE_FICLONE,
      );
    }
    for (const [src, filter] of job.effects) {
      inside(pub, "__effects", true);
      encode(["-f", "lavfi", "-i", filter, inside(pub, src)]);
    }
    const props = path.join(stage, "props.json");
    write(props, job.props);
    const out = path.join(stage, "render.mp4");
    const scale = preview && t.width % 4 === 0 && t.height % 4 === 0 ? 0.5 : 1;
    run(
      "node_modules/.bin/remotion",
      [
        "render",
        "src/index.ts",
        job.id,
        out,
        "--props=" + props,
        "--public-dir=" + pub,
        "--scale=" + scale,
        "--codec=h264",
        "--concurrency=2",
        "--log=error",
      ],
      { stdio: "inherit" },
    );
    const info = probe(out);
    const video = info.streams.find((s) => s.codec_type === "video"),
      audio = info.streams.find((s) => s.codec_type === "audio");
    const [num, den] = video.avg_frame_rate.split("/").map(Number);
    if (
      video.codec_name !== "h264" ||
      video.width !== t.width * scale ||
      video.height !== t.height * scale ||
      Number(video.nb_frames) !== job.frames ||
      num / den !== t.fps ||
      Math.abs(Number(info.format.duration) - job.frames / t.fps) > 0.12 ||
      (job.audio && !audio) ||
      (audio && audio.codec_name !== "aac")
    )
      throw Error("Параметры экспорта расходятся с таймлайном");
    const dir = inside(root, preview ? "08-preview" : "09-exports", true);
    const output = next(dir, job.id, ".mp4");
    fs.copyFileSync(out, output, fs.constants.COPYFILE_EXCL);
    return output;
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
  }
}
