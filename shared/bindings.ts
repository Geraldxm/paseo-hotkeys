/** Hotkey action ids. */
export type HotkeyAction = "rename" | "markUnread" | "cycleModel" | "cycleEffort" | "switchHost";

/**
 * Default combos. `Mod` is Cmd on macOS and Ctrl elsewhere. Keys use KeyboardEvent.code,
 * because Option changes KeyboardEvent.key on macOS (Option+R types "®").
 * rename matches upstream PR #8121 and cycleEffort matches PR #10147: once either lands,
 * Paseo's own dispatcher claims the combo first and this plugin's binding goes quiet.
 */
export const DEFAULT_BINDINGS: Record<HotkeyAction, string> = {
  rename: "Mod+Alt+KeyR",
  markUnread: "Mod+Alt+KeyU",
  cycleModel: "Mod+Alt+Slash",
  cycleEffort: "Mod+Shift+Slash",
  switchHost: "Mod+Alt+KeyJ",
};
