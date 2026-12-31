import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { project, inside, next, reserveFolder } from "./paths.mjs";
import { read, importMedia, encode } from "./media.mjs";
import { plan } from "./render.mjs";

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(tmpdir(), "cf-test-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}
test("reject traversal, links, duplicate project and duplicate output", (t) => {
  const dir = fixture(t);
  for (const n of ["", "../a", "_template", "/tmp", "a/b"])
    assert.throws(() => project(n));
  fs.symlinkSync(dir, path.join(dir, "link"));
  assert.throws(() => inside(dir, "link/test", true));
  assert.throws(() => inside(dir, "../test"));
  assert.throws(() => reserveFolder(dir));
  fs.writeFileSync(next(dir, "a", ".mp4"), "ok");
  assert.equal(path.basename(next(dir, "a", ".mp4")), "a-v002.mp4");
});
test("import preserves original and rejects duplicate", (t) => {
  const dir = fixture(t);
  const f = path.join(dir, "Тест 1.mov");
  fs.writeFileSync(f, "original");
  importMedia(dir, [f]);
  fs.writeFileSync(f, "other");
  assert.throws(() => importMedia(dir, [f]));
  assert.equal(
    fs.readFileSync(path.join(dir, "01-originals/video/Тест 1.mov"), "utf8"),
    "original",
  );
});
test("every template resolves and missing media are reported before render", (t) => {
  const root = fixture(t);
  for (const name of ["story", "product", "reel"]) {
    const edit = {
      ...read("library/templates/" + name + ".json"),
      project: path.basename(root),
      composition: "CutFlowTimeline",
      fps: 30,
    };
    const job = plan(root, edit);
    assert.ok(job.frames > 0);
    assert.deepEqual(job.missing, []);
    edit.scenes[0].src = "absent.mp4";
    assert.deepEqual(plan(root, edit).missing, ["absent.mp4"]);
    edit.scenes[0].frames = -1;
    assert.throws(() => plan(root, edit));
  }
});
test("new project and reference analyzer cannot replace existing work", (t) => {
  const cwd = fixture(t);
  fs.mkdirSync(path.join(cwd, "projects/example"), { recursive: true });
  const source = path.join(cwd, "clip.mp4");
  encode(["-f", "lavfi", "-i", "color=size=64x64:duration=1", source]);
  const dir = path.join(cwd, "review");
  fs.mkdirSync(dir);
  const plan = path.join(dir, "motion-plan.json");
  fs.writeFileSync(plan, "custom");
  for (const [tool, ...args] of [
    ["new-project", "example"],
    ["analyze-reference", source, dir],
  ]) {
    const result = spawnSync(
      process.execPath,
      [
        "--import",
        import.meta.resolve("tsx"),
        path.resolve("tools/" + tool + ".ts"),
        ...args,
      ],
      { cwd, encoding: "utf8" },
    );
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Папка уже существует/);
  }
  assert.equal(fs.readFileSync(plan, "utf8"), "custom");
  assert.deepEqual(fs.readdirSync(path.join(cwd, "projects/example")), []);
});

function studio(t) {
  const cwd = fixture(t);
  for (const dir of [
    "tools",
    "docs",
    "projects/_template",
    "library/templates",
    "library/styles",
    "library/palettes",
    "library/transitions",
    "library/captions",
    "library/sfx",
  ]) {
    fs.cpSync(dir, path.join(cwd, dir), { recursive: true });
  }
  fs.symlinkSync(
    path.resolve("node_modules"),
    path.join(cwd, "node_modules"),
    "junction",
  );
  const file = (...parts) => path.join(cwd, ...parts);
  const cli = (...args) => {
    const result = spawnSync(process.execPath, ["tools/cutflow.mjs", ...args], {
      cwd,
      encoding: "utf8",
    });
    assert.equal(result.status, 0, result.stderr);
  };
  cli("new", "test");
  return { cli, file, root: file("projects", "test") };
}

test("project map has working links and leaves user notes untouched", (t) => {
  const { cli, root } = studio(t);
  const prompt = path.join(root, "00-brief/prompts.txt");
  const html = fs.readFileSync(path.join(root, "ОТКРОЙ-МЕНЯ.html"), "utf8");
  const links = [...html.matchAll(/href="([^"]+)"/g)];
  assert.ok(links.length >= 12);
  for (const [, link] of links)
    assert.ok(fs.existsSync(inside(root, link.replace(/\/$/, ""))), link);
  assert.doesNotMatch(fs.readFileSync(prompt, "utf8"), /PROJECT_NAME/);
  fs.writeFileSync(prompt, "Свой текст");
  cli("guide", "test");
  assert.equal(fs.readFileSync(prompt, "utf8"), "Свой текст");
});

test("profile reuse preserves the second timeline content and rollback", (t) => {
  const { cli, file, root } = studio(t);
  fs.writeFileSync(path.join(root, "03-analysis/style.md"), "Крупные титры");
  cli("template", "test", "reel");
  cli("style:save", "test", "look");
  cli("style:save", "test", "look");
  const profile = read(file("library/saved-styles/look-v002.json"));
  assert.deepEqual(Object.keys(profile).sort(), [
    "captionStyle",
    "notes",
    "style",
    "transitions",
  ]);
  cli("new", "other");
  cli("template", "other", "story");
  const timeline = file("projects/other/06-timeline/timeline.json");
  const before = read(timeline);
  cli("style:apply", "other", "look-v001");
  const after = read(timeline);
  assert.equal(after.style, "neon");
  assert.equal(after.captionStyle, "punch");
  assert.equal(after.scenes[0].transition, "zoom");
  assert.equal(after.project, "other");
  for (const [i, s] of before.scenes.entries()) {
    assert.deepEqual(after.scenes[i], {
      ...s,
      transition: profile.transitions[i],
    });
  }
  cli("restore", "other", "v002");
  assert.deepEqual(read(timeline), before);
});

test("pause detection measures silence without modifying the input", (t) => {
  const { cli, root } = studio(t);
  const src = "01-originals/audio/Пример речи.wav";
  const f = path.join(root, src);
  encode(["-f", "lavfi", "-i", "sine=d=1,apad=pad_dur=1", f]);
  const original = fs.readFileSync(f);
  cli("pauses", "test", src);
  const { pauses } = read(path.join(root, "03-analysis/pauses-v001.json"));
  assert.equal(pauses.length, 1);
  assert.ok(Math.abs(pauses[0].start - 1) < 0.02);
  assert.equal(pauses[0].end, 2);
  assert.deepEqual(fs.readFileSync(f), original);
});

test("batch references respect nested paths and versioned analysis", (t) => {
  const { cli, root } = studio(t);
  const refs = path.join(root, "02-references");
  fs.mkdirSync(path.join(refs, "clips"));
  const src = path.join(refs, "пример 1.mp4");
  encode(["-f", "lavfi", "-i", "color=size=64x64:duration=1", src]);
  fs.copyFileSync(src, path.join(refs, "clips", "другой.mp4"));
  cli("references", "test");
  const analysis = path.join(root, "03-analysis");
  const first = path.join(analysis, "references-v001/ref-001/motion-plan.json");
  fs.writeFileSync(first, "custom");
  cli("references", "test");
  const index = read(path.join(analysis, "references-v002/index.json"));
  assert.deepEqual(
    index.map((x) => x.status),
    ["frames-ready", "frames-ready"],
  );
  assert.equal(fs.readFileSync(first, "utf8"), "custom");
});
