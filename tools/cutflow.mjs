import { guide } from "./guide.mjs";
import * as fs from "node:fs";
import path from "node:path";
import { inside, next, project } from "./paths.mjs";
import {
  ffmpeg,
  ffprobe,
  model,
  run,
  read,
  write,
  fileAt,
  category,
  probe,
  importMedia,
  sound,
  captions,
} from "./media.mjs";
import { plan, render } from "./render.mjs";
const [cmd, name, ...args] = process.argv.slice(2);
const timeline = "06-timeline/timeline.json";
const projects = () =>
  fs
    .readdirSync("projects", { withFileTypes: true })
    .filter((x) => x.isDirectory() && /^[a-z0-9][a-z0-9-]*$/.test(x.name))
    .map((x) => x.name);
function history(root) {
  for (const folder of [
    "05-assets/audio",
    "06-timeline/history",
    "07-captions",
    "08-preview",
    "09-exports",
  ]) {
    const dir = inside(root, folder);
    if (fs.existsSync(dir))
      for (const f of fs
        .readdirSync(dir)
        .filter((x) => !x.startsWith("."))
        .sort())
        console.log(folder + "/" + f);
  }
}
function status(n, details) {
  try {
    const root = project(n);
    const t = read(fileAt(root, timeline));
    if (details) {
      for (const dir of [
        "01-originals",
        "02-references",
        "07-captions",
        "08-preview",
        "09-exports",
      ]) {
        const p = inside(root, dir);
        if (fs.existsSync(p))
          console.log(
            dir,
            fs
              .readdirSync(p, { recursive: true, withFileTypes: true })
              .filter((x) => x.isFile() && !x.name.startsWith(".")).length,
          );
      }
    }
    if (!t.scenes?.length) {
      console.log(n + " — нет сцен");
      return false;
    }
    if (t.variants && !Object.hasOwn(t.variants, t.composition))
      throw Error("Не выбрана композиция");
    let ready = true;
    for (const id of Object.keys(t.variants ?? { [t.composition]: true })) {
      const job = plan(root, t, id);
      console.log(
        n +
          " / " +
          id +
          (t.composition === id ? " *" : "") +
          " — " +
          job.frames / t.fps +
          " с, " +
          (job.missing.length
            ? "нет файлов: " + job.missing.length
            : "материалы на месте"),
      );
      if (details) job.missing.forEach((x) => console.log("  " + x));
      if (job.missing.length) ready = false;
    }
    if (details) history(root);
    return ready;
  } catch (e) {
    console.error(n + " — " + e.message);
    return false;
  }
}
function save(root, t) {
  const file = fileAt(root, timeline);
  const backup = next(
    inside(root, "06-timeline/history", true),
    "timeline",
    ".json",
  );
  fs.copyFileSync(file, backup, fs.constants.COPYFILE_EXCL);
  const temp = backup + ".tmp";
  write(temp, t);
  fs.renameSync(temp, file);
  console.log("Сохранено", file, "Предыдущая версия", backup);
}
function archive(root) {
  const out = next(
    inside(".", ".archives", true),
    path.basename(root),
    ".tar.gz",
  );
  const files = [];
  function collect(p) {
    const st = fs.lstatSync(p);
    if (st.isSymbolicLink()) throw Error("Архив не включает ссылки: " + p);
    if (st.isDirectory()) {
      for (const f of fs.readdirSync(p)) {
        if (
          f.startsWith(".") ||
          f === "node_modules" ||
          (p === path.relative(".", root) &&
            ["04-proxies", "08-preview"].includes(f)) ||
          (p.startsWith(path.relative(".", root) + "/03-analysis/") &&
            f === "frames") ||
          /\.(key|pem|p12|pfx)$/i.test(f)
        )
          continue;
        collect(path.join(p, f));
      }
    } else if (st.isFile()) files.push(p);
  }
  for (const p of [
    path.relative(".", root),
    "library/templates",
    "library/sfx",
    "library/styles",
    "library/palettes",
    "library/transitions",
    "library/captions",
    "tools",
    "src",
    ".gitignore",
    "package.json",
    "package-lock.json",
    "tsconfig.json",
    "remotion.config.ts",
    "eslint.config.mjs",
    "README.md",
    "docs",
    "QUICKSTART.md",
    "START-HERE.md",
    "projects/_template",
  ])
    collect(p);
  const fd = fs.openSync(out, "wx", 0o600);
  try {
    run("tar", ["-czf", "-", "--null", "-T", "-"], {
      input: files.join("\0") + "\0",
      stdio: ["pipe", fd, "pipe"],
      env: { ...process.env, COPYFILE_DISABLE: "1" },
    });
  } finally {
    fs.closeSync(fd);
  }
  run("tar", ["-tzf", out], { stdio: ["ignore", "ignore", "pipe"] });
  console.log(out);
}
function main() {
  if (!cmd || cmd === "help")
    return console.log(
      "cf doctor | list | new NAME | status NAME | import NAME [--reference] FILE... | template NAME reel|story|product [CLIP...] | audio NAME FILE [BED] [--apply] | captions NAME FILE [ru] [--apply] | preview|export NAME [ID] | versions NAME | snapshot NAME | restore NAME v001 | guide NAME | pauses NAME FILE [SECONDS] | references NAME | style:save NAME SLUG | style:apply NAME SLUG-v001 | archive NAME",
    );
  if (cmd === "list") return projects().forEach((n) => status(n, false));
  if (cmd === "doctor") {
    const checks = [
      ["Node", process.execPath, ["-v"]],
      ["FFmpeg", ffmpeg, ["-version"]],
      ["FFprobe", ffprobe, ["-version"]],
      ["HyperFrames", process.execPath, ["tools/hyperframes.cjs", "doctor"]],
      [
        "Remotion",
        "node_modules/.bin/remotion",
        ["compositions", "--log=error"],
      ],
    ];
    for (const [label, bin, argv] of checks) {
      try {
        const msg = run(bin, argv);
        console.log("✓", label, msg.split("\n")[0]);
        if (label === "HyperFrames") console.log(msg.trim());
      } catch (e) {
        console.error("✗", label, e.message);
        process.exitCode = 1;
      }
    }
    console.log(
      "Whisper base:",
      fs.existsSync(model) && fs.existsSync(".venv/bin/whisper")
        ? "установлен"
        : "не установлен",
    );
    if (name) {
      if (!status(name, true)) process.exitCode = 1;
    } else projects().forEach((n) => status(n, false));
    return;
  }
  if (cmd === "new")
    return run(
      process.execPath,
      ["--import", "tsx", "tools/new-project.ts", name ?? ""],
      { stdio: "inherit" },
    );
  const root = project(name);
  if (!fs.statSync(root, { throwIfNoEntry: false })?.isDirectory())
    throw Error("Нет проекта " + name);
  if (cmd === "status") {
    if (!status(name, true)) process.exitCode = 1;
    return;
  }
  if (cmd === "guide") return console.log(guide(root));
  if (cmd === "pauses" || cmd === "references") {
    const tool = cmd === "pauses" ? "tools/cuts.mjs" : "tools/references.mjs";
    return run(process.execPath, [tool, name, ...args], { stdio: "inherit" });
  }
  if (cmd === "import") return importMedia(root, args);
  if (cmd === "versions") return history(root);
  if (cmd === "archive") return archive(root);
  if (cmd === "audio" || cmd === "captions") {
    const apply = args.at(-1) === "--apply";
    if (apply) args.pop();
    const edit = apply ? read(fileAt(root, timeline)) : null;
    if (apply && edit.composition !== "CutFlowTimeline")
      throw Error("--apply требует CutFlowTimeline");
    const result = (cmd === "audio" ? sound : captions)(root, ...args);
    console.log(result);
    if (apply) save(root, { ...edit, [cmd]: result });
    return;
  }
  const t = read(fileAt(root, timeline));
  if (cmd === "style:save" || cmd === "style:apply") {
    const label = args[0] ?? "";
    if (
      !/^[a-z0-9][a-z0-9-]*$/.test(label) ||
      label.length > (cmd === "style:save" ? 60 : 80)
    )
      throw Error("Укажите имя стиля или версию");
    const dir = inside(".", "library/saved-styles", true);
    if (cmd === "style:save") {
      const notes = fs
        .readFileSync(fileAt(root, "03-analysis/style.md"), "utf8")
        .trim();
      if (!notes) throw Error("Нужно описание стиля");
      const data = { notes };
      if (t.composition === "CutFlowTimeline" && t.scenes?.length) {
        plan(root, t);
        data.style = t.style;
        data.captionStyle = t.captionStyle ?? "classic";
        data.transitions = t.scenes.map((s) => s.transition ?? "cut");
      }
      const out = next(dir, label, ".json");
      write(out, data);
      return console.log(out);
    }
    const data = read(fileAt(dir, label + ".json"));
    if (!data.transitions?.length)
      throw Error("Сохранено только описание. Примени его по тексту профиля.");
    if (t.composition !== "CutFlowTimeline" || !t.scenes?.length)
      throw Error("Подготовьте сцены CutFlowTimeline");
    const edit = {
      ...t,
      style: data.style,
      captionStyle: data.captionStyle,
      styleProfile: label,
      scenes: t.scenes.map((s, i) => ({
        ...s,
        transition: data.transitions[i % data.transitions.length],
      })),
    };
    plan(root, edit);
    const local = next(
      inside(root, "03-analysis", true),
      "style-profile",
      ".json",
    );
    write(local, data);
    return save(root, edit);
  }
  if (cmd === "snapshot") {
    const out = next(
      inside(root, "06-timeline/history", true),
      "timeline",
      ".json",
    );
    write(out, t);
    return console.log(out);
  }
  if (cmd === "restore") {
    if (!/^v\d{3,}$/.test(args[0])) throw Error("Укажите vNNN");
    const old = read(
      fileAt(root, "06-timeline/history/timeline-" + args[0] + ".json"),
    );
    if (old.project !== name) throw Error("Другой проект");
    return save(root, old);
  }
  if (cmd === "template") {
    if (!/^[a-z0-9-]+$/.test(args[0] ?? ""))
      throw Error("Выберите reel, story или product");
    const data = read(fileAt("library/templates", args[0] + ".json"));
    const edit = {
      version: 1,
      project: name,
      composition: "CutFlowTimeline",
      props: timeline,
      fps: 30,
      ...data,
    };
    if (args.length > 1) {
      edit.scenes = args.slice(1).map((src, i) => {
        const file = fileAt(root, src);
        const kind = category(file);
        const shot = data.scenes[i % data.scenes.length];
        const frames =
          kind === "images"
            ? shot.frames
            : Math.floor(Number(probe(file).format.duration) * edit.fps);
        return { src, frames, transition: shot.transition };
      });
    }
    plan(root, edit);
    return save(root, edit);
  }
  if (cmd === "preview" || cmd === "export")
    return console.log(render(root, t, args[0], cmd === "preview"));
  throw Error("См. npm run cf -- help");
}
try {
  main();
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
