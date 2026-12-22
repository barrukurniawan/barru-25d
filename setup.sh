#!/bin/sh
# One-time setup. Needs Node, Google Chrome, ffmpeg and uv.
set -e; cd "$(dirname "$0")"
[ -e node_modules/playwright ] && [ -e node_modules/three ] && [ -e node_modules/esbuild ] || PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install
{ echo 'window.THREE=(function(){var module={exports:{}},exports=module.exports;'; cat node_modules/three/build/three.cjs; echo ';return module.exports;})();'; } > engine/three.js
[ -e .venv/bin/python ] || { uv venv .venv --python 3.11 && VIRTUAL_ENV="$PWD/.venv" uv pip install faster-whisper numpy; }
# second skill: camera and shot directing (only when installed as a Claude skill; never replaces something that is there)
case "$PWD" in */.claude/skills/*) L="$(dirname "$PWD")/barru-cinematic"; [ -e "$L" ] || [ -L "$L" ] || ln -s "$PWD/cinematic" "$L";; esac
echo "ready"
