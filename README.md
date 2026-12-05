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

The shared machines pin and build this plugin themselves through QZ_BASIC_TOOLS
(`paseo/plugins.lock.json`); nothing is copied from this tree. Push the commit, then:

```bash
cd ~/Code/QZ_BASIC_TOOLS
paseo/plugins.sh bump paseo-hotkeys main   # pin the pushed commit; commit, push and deploy QZ_BASIC_TOOLS
paseo/plugins.sh sync paseo-hotkeys        # the target fetches, builds and registers paseo-hotkeys@<commit12>
```

On a target you can run `qz_paseo_plugin sync` directly instead. The runtime dependency
(`@getpaseo/client`) is installed by the manifest's `build` step (`npm ci --omit=dev`), the same step
Paseo runs for a git install. Running daemons switch to the new version on their next restart
(`paseo_update <project>`). Details: `paseo/README.md` in QZ_BASIC_TOOLS.
