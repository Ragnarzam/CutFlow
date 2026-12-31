# CutFlow workflow

For new AI-generated shots, follow the [AI video production playbook](ai-video-playbook.md) before generation. For editing existing footage, use the relevant steps below.

[Команды, шаблоны, архивы и версии](studio.md)

CutFlow keeps the source media immutable and stores every derived artifact beside the project brief.

1. Create a project with `npm run new:project -- project-name`.
2. Put camera files in `01-originals/` and permitted reference files in `02-references/`.
3. Probe each source with `npm run probe -- <file>`.
4. Run Whisper from `.venv/bin/whisper` when the Python tools are installed.
5. Record scene choices in `06-timeline/timeline.json`.
6. Use Remotion for the deterministic composition and HyperFrames-compatible HTML motion where appropriate.
7. Keep review renders in `08-preview/`, then render full-resolution versioned deliverables to `09-exports/`.

## Local tools

Node packages provide Remotion, FFmpeg, FFprobe, and caption types. The optional Python environment provides `yt-dlp` and OpenAI Whisper. A project can be used without the Python environment for composition and rendering.
