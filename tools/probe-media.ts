import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import {ffprobe} from "./media.mjs";

const input = process.argv[2];
if (!input) { console.error("Usage: npm run probe -- path/to/video-or-audio"); process.exit(1); }
const absolute = resolve(input);
if (!existsSync(absolute)) { console.error(`File not found: ${absolute}`); process.exit(1); }
console.log(execFileSync(ffprobe, ["-v", "quiet", "-print_format", "json", "-show_format", "-show_streams", absolute], { encoding: "utf8" }));
