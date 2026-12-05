#!/usr/bin/env bash
# SessionStart hook for Claude Code cloud sessions: installs uv, which CI uses to validate the JSON
# data (uvx check-jsonschema) and the cloud VM may lack. Does nothing on a local machine.
set -euo pipefail
[ "${CLAUDE_CODE_REMOTE:-}" = true ] || exit 0

bin="$HOME/.local/bin"
if ! command -v uv > /dev/null 2>&1 && [ ! -x "$bin/uv" ]; then
  # Astral's official installer; CI's setup-uv also takes the latest release.
  curl -LsSf https://astral.sh/uv/install.sh |
    env UV_INSTALL_DIR="$bin" UV_NO_MODIFY_PATH=1 sh > /dev/null 2>&1
fi

if [ -n "${CLAUDE_ENV_FILE:-}" ]; then
  echo "export PATH=\"$bin:\$PATH\"" >> "$CLAUDE_ENV_FILE"
fi
