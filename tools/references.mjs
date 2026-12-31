import fs from "node:fs";
import path from "node:path";
import { project, inside, next } from "./paths.mjs";
import { run, write } from "./media.mjs";
const root = project(process.argv[2]);
const refs = inside(root, "02-references");
const list = [];
function collect(dir) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    if (f.isSymbolicLink() || f.name.startsWith(".")) continue;
    const file = path.join(dir, f.name);
    if (f.isDirectory()) collect(file);
    else if (
      f.isFile() &&
      /\.(mp4|mov|webm|mkv|avi|m4v|mts|mxf)$/i.test(f.name)
    )
      list.push(file);
  }
}
collect(refs);
if (!list.length)
  throw Error(
    "Нет локальных видео в 02-references. Проверьте вложения и links.txt.",
  );
const dir = next(inside(root, "03-analysis", true), "references");
fs.mkdirSync(dir);
const rows = [];
for (const [i, file] of list.sort().entries()) {
  const folder = "ref-" + String(i + 1).padStart(3, "0");
  const out = path.join(dir, folder);
  const item = { file: path.relative(root, file), folder };
  try {
    run(
      process.execPath,
      ["--import", "tsx", "tools/analyze-reference.ts", file, out],
      { stdio: "inherit" },
    );
    if (!fs.existsSync(path.join(out, "frames", "frame-0001.jpg")))
      throw Error("Нет кадров");
    item.status = "frames-ready";
  } catch (e) {
    item.status = "failed";
    process.exitCode = 1;
    console.error(file, e.message);
  }
  rows.push(item);
}
write(path.join(dir, "index.json"), rows);
console.log(dir);
