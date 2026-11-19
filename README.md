# paseo-hotkeys

A Paseo plugin that adds keyboard shortcuts: rename workspace, mark unread, step model/effort,
open the model picker, start a conversation on another host. Defaults and limits are in
[OVERVIEW.md](OVERVIEW.md); bindings are configurable under Settings → Plugins → Hotkeys.

## Develop

```bash
npm install
npx tsc --noEmit
paseo plugin install "$PWD"          # once, on the local daemon
paseo plugin reload paseo-hotkeys    # after each change
paseo plugin logs paseo-hotkeys      # [hotkeys] lines carry client-side diagnostics
```

The local daemon reads this working tree in place.

## Deploy to the QZ daemons

IMOPD (`codex_env/paseo_mopd`) and ILIUYANG (`codex_env/paseo_liuyang`) share one copy on the
shared disk. Those machines have no node/npm on PATH, so `node_modules` there was installed once
from this machine (`npm ci --omit=dev`, then copied). Code updates skip it:

```bash
B=/inspire/hdd/global_user/gexinmu-253108100065

# 1. Sync code. --delete leaves the excluded remote node_modules alone.
rsync -a --delete --exclude .git --exclude node_modules ./ IMOPD:$B/Scripts/paseo_plugins/paseo-hotkeys/

# 2. Reload on both daemons.
ssh IMOPD    "$B/Scripts/.bin/paseo --home $B/codex_env/paseo_mopd    plugin reload paseo-hotkeys"
ssh ILIUYANG "$B/Scripts/.bin/paseo --home $B/codex_env/paseo_liuyang plugin reload paseo-hotkeys"
```

When dependencies change, refresh the remote `node_modules` from a production-only install:

```bash
tmp=$(mktemp -d) && git archive HEAD | tar -x -C "$tmp" && (cd "$tmp" && npm ci --omit=dev --ignore-scripts)
rsync -a --delete "$tmp/node_modules/" IMOPD:$B/Scripts/paseo_plugins/paseo-hotkeys/node_modules/ && rm -rf "$tmp"
```

First install on a new daemon: enable plugins (`paseo --home <home> daemon config set pluginsEnabled true`
then `daemon reload`), then `paseo --home <home> plugin install $B/Scripts/paseo_plugins/paseo-hotkeys`.
