# Hotkeys

Extra keyboard shortcuts for Paseo on desktop and web, configurable under Settings → Plugins → Hotkeys.

| Action | Default |
| --- | --- |
| Rename workspace | ⌘⌥R |
| Mark workspace unread | ⌘⌥U |
| Effort down / up | ⌘⌥, / ⌘⌥. |
| Previous / next model | ⇧⌘⌥, / ⇧⌘⌥. |
| Open the model picker | ⌃⇧M |
| New conversation on another host | ⌘⌥J |

Model and effort keys step through the same order as Paseo's pickers and stop at either end. They
work in running agents, new agent tabs and the New workspace screen.

Limits: phones and tablets get no hotkeys (each action is also in the Command Center, ⌘K). Mark
unread needs this plugin installed on the host that owns the workspace. Combos Paseo already uses
cannot be recorded. Some actions rely on Paseo internals (the app route, the model selector's test
id, Paseo's own ⌘N), so a Paseo update can break them until the plugin follows.
