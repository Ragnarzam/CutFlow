import { guide } from "./guide.mjs";
import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { project, reserveFolder } from "./paths.mjs";

const name = process.argv[2];
if (!name || !/^[a-z0-9][a-z0-9-]*$/.test(name)) {
  console.error("Usage: npm run new:project -- project-name");
  process.exit(1);
}
const root = project(name);
reserveFolder(root);
for (const directory of [
  "00-brief",
  "01-originals/video",
  "01-originals/audio",
  "01-originals/images",
  "02-references",
  "03-analysis",
  "04-proxies",
  "05-assets",
  "06-timeline",
  "07-captions",
  "08-preview",
  "09-exports",
  "10-feedback",
])
  mkdirSync(join(root, directory), { recursive: true });
writeFileSync(
  join(root, "00-brief", "brief.md"),
  `# ${name}\n\n## Что сделать\n\n## Формат и длительность\n\n## Примеры и ссылки\n`,
);
writeFileSync(
  join(root, "06-timeline", "timeline.json"),
  JSON.stringify({ version: 1, project: name, scenes: [] }, null, 2) + "\n",
);
writeFileSync(
  join(root, "03-analysis", "README.md"),
  "Здесь будут разборы, паузы и таймкоды.\n",
);
cpSync(
  "projects/_template/06-timeline/demo-props.json",
  join(root, "06-timeline", "demo-props.json"),
);
console.log(`Created ${root}`);
console.log(guide(root));
