import fs from "node:fs";
import path from "node:path";
import { inside } from "./paths.mjs";

export function guide(root) {
  const name = path.basename(root);
  inside(root, "00-brief", true);
  const map = "ОТКРОЙ-МЕНЯ.html";
  for (const [template, dest] of [
    ["PROJECT.html", map],
    ["prompts.txt", "00-brief/prompts.txt"],
    ["links.txt", "00-brief/links.txt"],
  ]) {
    const target = inside(root, dest);
    if (fs.existsSync(target)) continue;
    const source = fs.readFileSync(
      new URL("../docs/" + template, import.meta.url),
      "utf8",
    );
    fs.writeFileSync(target, source.replaceAll("PROJECT_NAME", name), {
      flag: "wx",
    });
  }
  return inside(root, map);
}
