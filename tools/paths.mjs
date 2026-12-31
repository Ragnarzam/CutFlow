import * as fs from "node:fs";
import path from "node:path";

export function inside(root, file, create = false) {
  if (
    typeof file !== "string" ||
    !file ||
    path.isAbsolute(file) ||
    file.split(/[\\/]/).some((x) => !x || x === ".." || x === ".")
  )
    throw Error("Недопустимый путь: " + file);
  let p = path.resolve(root);
  for (const part of file.split("/")) {
    p = path.join(p, part);
    const st = fs.lstatSync(p, { throwIfNoEntry: false });
    if (st?.isSymbolicLink()) throw Error("Ссылка запрещена: " + p);
    if (!st && create) fs.mkdirSync(p);
  }
  return p;
}
export function project(name) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(name || ""))
    throw Error("Укажите имя проекта (a-z, 0-9, -)");
  return inside(".", "projects/" + name);
}
export function reserveFolder(dir) {
  if (fs.lstatSync(dir, { throwIfNoEntry: false }))
    throw Error("Папка уже существует: " + dir);
  fs.mkdirSync(path.dirname(dir), { recursive: true });
  fs.mkdirSync(dir);
}
export function next(dir, stem, ext = "") {
  for (let i = 1; ; i++) {
    const out = path.join(dir, stem + "-v" + String(i).padStart(3, "0") + ext);
    if (!fs.lstatSync(out, { throwIfNoEntry: false })) return out;
  }
}
