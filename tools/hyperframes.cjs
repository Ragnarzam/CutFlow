const path = require("node:path");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
function localBinary(name, pkg, field) {
  try { const x = require(pkg); const p = field ? x[field] : x; if (p) { fs.accessSync(p, fs.constants.X_OK); return p; } } catch {}
  for (const d of (process.env.PATH || "").split(path.delimiter)) { const p = path.join(d, name); try { fs.accessSync(p, fs.constants.X_OK); return p; } catch {} }
  return name;
}
const root = path.resolve(__dirname, "..");
const cli = path.join(root, "node_modules/hyperframes/bin/hyperframes.mjs");
const result = spawnSync(process.execPath, [cli, ...process.argv.slice(2)], {
  stdio: "inherit",
  env: {
    ...process.env,
    HYPERFRAMES_NO_TELEMETRY: "1",
    HYPERFRAMES_CACHE_DIR: path.join(root, "cache/hyperframes"),
    ...(process.env.HYPERFRAMES_BROWSER_PATH ? {HYPERFRAMES_BROWSER_PATH: process.env.HYPERFRAMES_BROWSER_PATH} : {}),
    HYPERFRAMES_FFMPEG_PATH: process.env.FFMPEG_PATH || localBinary("ffmpeg", "ffmpeg-static"),
    HYPERFRAMES_FFPROBE_PATH: process.env.FFPROBE_PATH || localBinary("ffprobe", "@ffprobe-installer/ffprobe", "path"),
  },
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
