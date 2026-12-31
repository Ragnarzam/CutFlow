# Local FFmpeg MCP

Optional server source: `mcp/ffmpeg-mcp`. It retains the upstream MIT licence. Install dependencies and build:

```sh
cd mcp/ffmpeg-mcp
npm ci
npm run build
npm test
```

Set `FFMPEG_PATH` and `FFPROBE_PATH` to binaries installed on your machine, and set `FFMPEG_MCP_WORKDIR` to the intended workspace. Configure your agent manually using [Codex example](codex-config.example.toml) or [Antigravity example](antigravity-mcp.example.json); replace all placeholder paths and restrict the workspace to the intended project. No external service is required for this server.

The server provides probe, trim, concat, convert, audio extraction, thumbnails, subtitles, overlay, silence detection and optional automatic subtitles.
