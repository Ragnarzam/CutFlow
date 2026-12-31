#!/usr/bin/env bash
set -euo pipefail
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PYTHON_BIN="${PROJECT_ROOT}/.venv/bin/python"
if [ ! -x "$PYTHON_BIN" ]; then python3 -m venv "${PROJECT_ROOT}/.venv"; fi
"${PROJECT_ROOT}/.venv/bin/python" -m pip install --upgrade pip
"${PROJECT_ROOT}/.venv/bin/python" -m pip install yt-dlp openai-whisper edge-tts
echo "Python tools installed in ${PROJECT_ROOT}/.venv"
