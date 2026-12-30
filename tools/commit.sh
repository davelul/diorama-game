#!/usr/bin/env bash
# Commit only the given paths, serialised machine-wide (the working tree and index are shared).
#   tools/commit.sh "area: message" path [path...]
set -euo pipefail
cd "$(dirname "$0")/.."
msg="$1"; shift
exec 9>/tmp/vitrine-git.lock
flock -w 60 9
git reset -q
git add -A -- "$@"
if git diff --cached --quiet; then echo "nothing to commit in: $*"; exit 0; fi
git commit -q -m "$msg" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01LTw1UD3KfmoX46VuKLvfeb"
git show --stat --format='%h %s' HEAD | tail -12
