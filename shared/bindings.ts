/** Hotkey action ids. */
export type HotkeyAction =
  | "rename"
  | "markUnread"
  | "modelPrev"
  | "modelNext"
  | "effortPrev"
  | "effortNext"
  | "switchHost";

/**
 * Default combos. `Mod` is Cmd on macOS and Ctrl elsewhere. Keys use KeyboardEvent.code,
 * because Option changes KeyboardEvent.key on macOS (Option+R types "®"); `<` and `>` are the
 * Comma and Period keys.
 *
 * - rename matches upstream PR #8121: once it lands, Paseo's own dispatcher claims the combo first
 *   and this binding goes quiet.
 * - effort uses Cmd+< / Cmd+> (Shift+Comma/Period). Cmd+Shift+/ from PR #10147 is unusable here:
 *   macOS reserves it for Help-menu search before the page sees it.
 * - model uses Cmd+Option+< / Cmd+Option+>. Plain Cmd+, and Cmd+. are Paseo's settings and
 *   interrupt shortcuts, so Shift or Option is always held.
 */
export const DEFAULT_BINDINGS: Record<HotkeyAction, string> = {
  rename: "Mod+Alt+KeyR",
  markUnread: "Mod+Alt+KeyU",
  effortPrev: "Mod+Shift+Comma",
  effortNext: "Mod+Shift+Period",
  modelPrev: "Mod+Alt+Shift+Comma",
  modelNext: "Mod+Alt+Shift+Period",
  switchHost: "Mod+Alt+KeyJ",
};

/**
 * Optional per-provider model order for the model keys. A provider missing here steps through
 * its whole selectable catalog in the order Paseo's model picker lists it.
 */
export const FAVORITE_MODELS: Record<string, string[]> = {};
