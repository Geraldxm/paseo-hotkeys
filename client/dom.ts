/**
 * The plugin typechecks without the DOM library (cross-platform rule). The hotkey layer is
 * deliberately web/desktop-only, so declare exactly the DOM surface it touches.
 */
export interface KeyEventLike {
  readonly code: string;
  readonly key: string;
  readonly metaKey: boolean;
  readonly ctrlKey: boolean;
  readonly altKey: boolean;
  readonly shiftKey: boolean;
  readonly repeat: boolean;
  readonly isComposing: boolean;
  readonly keyCode: number;
  preventDefault(): void;
  stopImmediatePropagation(): void;
}

interface WindowLike {
  addEventListener(type: "keydown", listener: (event: KeyEventLike) => void, capture: boolean): void;
  removeEventListener(type: "keydown", listener: (event: KeyEventLike) => void, capture: boolean): void;
  location?: { pathname: string; hash: string; href: string };
  navigator?: { platform?: string; userAgent?: string };
}

export function getWindow(): WindowLike | null {
  const candidate = (globalThis as { window?: WindowLike }).window;
  return candidate && typeof candidate.addEventListener === "function" ? candidate : null;
}

export function isMac(): boolean {
  const nav = getWindow()?.navigator;
  return /Mac|iPhone|iPad/.test(nav?.platform ?? nav?.userAgent ?? "");
}
