import type { KeyEventLike } from "./dom";

export interface Combo {
  code: string;
  meta: boolean;
  ctrl: boolean;
  alt: boolean;
  shift: boolean;
}

/** Parses "Mod+Alt+KeyR". `Mod` is Cmd on macOS and Ctrl elsewhere. */
export function parseCombo(spec: string, mac: boolean): Combo | null {
  const parts = spec.split("+").map((part) => part.trim()).filter(Boolean);
  const code = parts.pop();
  if (!code) return null;
  const combo: Combo = { code, meta: false, ctrl: false, alt: false, shift: false };
  for (const part of parts) {
    switch (part.toLowerCase()) {
      case "mod":
        if (mac) combo.meta = true;
        else combo.ctrl = true;
        break;
      case "cmd":
      case "meta":
        combo.meta = true;
        break;
      case "ctrl":
        combo.ctrl = true;
        break;
      case "alt":
      case "option":
        combo.alt = true;
        break;
      case "shift":
        combo.shift = true;
        break;
      default:
        return null;
    }
  }
  return combo;
}

export function matchesCombo(event: KeyEventLike, combo: Combo): boolean {
  return (
    event.code === combo.code &&
    event.metaKey === combo.meta &&
    event.ctrlKey === combo.ctrl &&
    event.altKey === combo.alt &&
    event.shiftKey === combo.shift
  );
}

/** Mac-style label for a combo, e.g. ⌘⌥R. */
export function formatCombo(combo: Combo): string {
  const key = combo.code.replace(/^Key/, "").replace(/^Digit/, "").replace("Slash", "/");
  return `${combo.ctrl ? "⌃" : ""}${combo.alt ? "⌥" : ""}${combo.shift ? "⇧" : ""}${combo.meta ? "⌘" : ""}${key}`;
}
