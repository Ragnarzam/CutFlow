# CutFlow

A local-first, code-driven video editing toolkit for developers and AI-assisted creative workflows. Keep your original footage on your computer, define editing choices in a versioned JSON timeline, and render reproducible videos with Remotion and FFmpeg.

## Features
- Project scaffolding with separate originals, references, analysis, assets, timelines, captions, previews and exports.
- Media import and probing, reference-motion analysis and pause detection.
- Vertical reels, landscape stories and square product-video templates.
- Reusable visual styles, transitions and caption presets.
- Timeline snapshots, restoration and versioned exports.
- Optional local FFmpeg MCP tools and Whisper transcription. No API key is required for core editing or rendering.

CutFlow is a toolkit, not a hosted generative-video service. External AI agents and optional services are separate; their own accounts, licences and quotas apply.

## Quick start
Install Node.js according to `package.json`, plus FFmpeg and FFprobe on your PATH if the packaged binaries are unavailable.

```sh
npm ci
npm run test:studio
npm run check
npm run dev
```

Open Remotion Studio to inspect the compositions, or render the generated demonstration:

```sh
npm run render:demo
npm run new:project -- my-video
npm run cf -- help
npm run doctor
```

Do not commit personal project media or credentials. The example templates contain no user footage.

- [Workflow](docs/workflow.md)
- [AI video production playbook](docs/ai-video-playbook.md): reference packs, colour-coded previs, shot contracts and acceptance gates.
- [Studio commands (Russian)](docs/studio.md)
- [MCP configuration](docs/mcp.md)
- [Getting started (Russian)](START-HERE.md)

## Third-party software

Remotion, React, HyperFrames, FFmpeg and other dependencies are distributed independently under their own respective terms. The optional bundled FFmpeg MCP source retains its upstream MIT licence and author attribution in `mcp/ffmpeg-mcp/LICENSE`.

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). The project source is released under the [MIT license](LICENSE); bundled third-party source retains its own original licence.
