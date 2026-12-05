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

The shared machines get a pinned, built copy through QZ_BASIC_TOOLS, not by copying this tree.
Push the commit, then on the Mac:

```bash
cd ~/Code/QZ_BASIC_TOOLS
paseo_plugins/deploy.sh bump paseo-hotkeys main   # pin the pushed commit in plugins.lock.json, then commit QZ_BASIC_TOOLS
paseo_plugins/deploy.sh install paseo-hotkeys     # build on the shared machine into Scripts/paseo_plugins/paseo-hotkeys@<commit12>
```

The runtime dependency (`@getpaseo/client`) is installed by the manifest's `build` step
(`npm ci --omit=dev`), the same step Paseo runs for a git install. Running daemons switch to the new
version on their next restart (`paseo_update <project>`). Details: `paseo_plugins/README.md` in
QZ_BASIC_TOOLS.
