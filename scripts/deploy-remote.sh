#!/usr/bin/env bash
# Deploy this plugin to remote Paseo daemons that share one disk.
#
# The remote machines have no node/npm on PATH (only the daemon's bundled node), so the plugin is
# staged locally with production dependencies only, copied to the shared disk, and installed there
# as a directory source. Each daemon reads the same directory in place.
#
# Usage: scripts/deploy-remote.sh            # sync code + reload (install on first run)
# Env:   SSH_HOST    any machine that sees the shared disk (default IMOPD)
#        REMOTE_DIR  plugin directory on the shared disk
#        TARGETS     "sshAlias:paseoHome ..." daemons to install/reload on
set -euo pipefail

ROOT=/inspire/hdd/global_user/gexinmu-253108100065
SSH_HOST=${SSH_HOST:-IMOPD}
REMOTE_DIR=${REMOTE_DIR:-$ROOT/paseo-plugins/paseo-hotkeys}
TARGETS=${TARGETS:-"IMOPD:$ROOT/codex_env/paseo_mopd ILIUYANG:$ROOT/codex_env/paseo_liuyang"}
PASEO=$ROOT/Scripts/.bin/paseo

here=$(cd "$(dirname "$0")/.." && pwd)
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT

# Committed files only, so the deployed code matches a commit.
git -C "$here" archive HEAD | tar -x -C "$stage"
(cd "$stage" && npm ci --omit=dev --ignore-scripts --no-audit --no-fund --silent)
echo "staged $(git -C "$here" rev-parse --short HEAD) -> $SSH_HOST:$REMOTE_DIR"

ssh "$SSH_HOST" "mkdir -p '$REMOTE_DIR'"
rsync -a --delete --exclude .git "$stage/" "$SSH_HOST:$REMOTE_DIR/"

for target in $TARGETS; do
  host=${target%%:*}
  home=${target#*:}
  ssh "$host" "set -e
    if $PASEO --home '$home' plugin ls paseo-hotkeys >/dev/null 2>&1; then
      $PASEO --home '$home' plugin reload paseo-hotkeys
    else
      $PASEO --home '$home' plugin install '$REMOTE_DIR'
    fi" | grep -E 'PLUGIN|paseo-hotkeys' | cut -c1-110 | sed "s/^/[$host] /"
done
