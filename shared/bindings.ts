/** Hotkey action ids. */
export type HotkeyAction =
  | "rename"
  | "markUnread"
  | "modelPrev"
  | "modelNext"
  | "effortPrev"
  | "effortNext"
  | "openModelPicker"
  | "switchHost";

/**
 * Default combos. `Mod` is Cmd on macOS and Ctrl elsewhere. Keys use KeyboardEvent.code,
 * because Option changes KeyboardEvent.key on macOS (Option+R types "®"); `<` and `>` are the
 * Comma and Period keys.
 *
 * - rename matches upstream PR #8121: once it lands, Paseo's own dispatcher claims the combo first
 *   and this binding goes quiet.
 * - effort uses Cmd+Option+, / Cmd+Option+. and model adds Shift to the same keys. Plain Cmd+,
 *   and Cmd+. are Paseo's settings and interrupt shortcuts, so Option is always held.
 *   Cmd+Shift+/ from PR #10147 is unusable here: macOS reserves it for Help-menu search.
 */
export const DEFAULT_BINDINGS: Record<HotkeyAction, string> = {
  rename: "Mod+Alt+KeyR",
  markUnread: "Mod+Alt+KeyU",
  effortPrev: "Mod+Alt+Comma",
  effortNext: "Mod+Alt+Period",
  modelPrev: "Mod+Alt+Shift+Comma",
  modelNext: "Mod+Alt+Shift+Period",
  // Literal Control on every platform, as requested; on macOS no Paseo shortcut uses Ctrl+Shift+M.
  openModelPicker: "Ctrl+Shift+KeyM",
  switchHost: "Mod+Alt+KeyJ",
};
