import type { PluginClientContext } from "@getpaseo/plugin/client";
import { DEFAULT_BINDINGS, type HotkeyAction } from "../shared/bindings";
import { debugRpc, whoamiRpc } from "../shared/rpc";
import { activeContext, type ActiveContext } from "./context";
import { getWindow, isMac, type KeyEventLike } from "./dom";
import { matchesCombo, parseCombo, type Combo } from "./keys";

/** One evaluated copy of this plugin: the app evaluates the client bundle once per host it is installed on. */
export interface Install {
  client: PluginClientContext;
  /** Daemon this copy came from; null until whoami answers. */
  serverId: string | null;
  run(action: HotkeyAction, install: Install, ctx: ActiveContext): Promise<void>;
  attach(): () => void;
}

interface Hub {
  installs: Set<Install>;
  active: Install | null;
  detach: (() => void) | null;
}

const HUB_KEY = "__paseoHotkeysHub__";

function hub(): Hub {
  const scope = globalThis as unknown as Record<string, Hub | undefined>;
  return (scope[HUB_KEY] ??= { installs: new Set(), active: null, detach: null });
}

/** The newest copy owns the single window listener, so a reload swaps in new code. */
function takeOver(state: Hub, install: Install | null) {
  state.detach?.();
  state.detach = null;
  state.active = install;
  if (install) state.detach = install.attach();
}

export function registerInstall(install: Install): () => void {
  const state = hub();
  state.installs.add(install);
  takeOver(state, install);
  void install.client
    .rpc(whoamiRpc, {})
    .then((self) => {
      install.serverId = self.serverId;
    })
    .catch(() => {});
  return () => {
    state.installs.delete(install);
    if (state.active === install) {
      const next = [...state.installs].pop() ?? null;
      takeOver(state, next);
    }
  };
}

/** Prefer the copy installed on the host on screen; fall back to any copy. */
export function pickInstall(serverId: string | null): Install | null {
  const state = hub();
  const installs = [...state.installs];
  return installs.find((install) => install.serverId === serverId) ?? state.active ?? installs[0] ?? null;
}

export function installOn(serverId: string | null): Install | null {
  return [...hub().installs].find((install) => install.serverId === serverId) ?? null;
}

export function debug(event: string, data?: Record<string, unknown>) {
  const install = hub().active;
  void install?.client.rpc(debugRpc, { event, data }).catch(() => {});
}

export function createKeyListener(): () => void {
  const win = getWindow();
  if (!win) return () => {};
  const mac = isMac();
  const bindings = Object.entries(DEFAULT_BINDINGS)
    .map(([action, spec]) => [action as HotkeyAction, parseCombo(spec, mac)] as const)
    .filter((entry): entry is readonly [HotkeyAction, Combo] => entry[1] !== null);

  const onKeyDown = (event: KeyEventLike) => {
    // IME composition (Chinese/Japanese input) and auto-repeat never trigger an action.
    if (event.isComposing || event.keyCode === 229 || event.repeat) return;
    const hit = bindings.find(([, combo]) => matchesCombo(event, combo));
    if (!hit) return;
    const [action] = hit;
    const ctx = activeContext();
    const install = pickInstall(ctx.serverId);
    if (!install) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    debug("hotkey", { action, ctx, installServerId: install.serverId, installs: hub().installs.size });
    install.run(action, install, ctx).catch((error: unknown) => {
      debug("action-error", { action, message: error instanceof Error ? error.message : String(error) });
    });
  };

  // Capture phase on window, registered after Paseo's own dispatcher: a combo Paseo binds is
  // consumed there (stopImmediatePropagation) and never reaches this listener.
  win.addEventListener("keydown", onKeyDown, true);
  return () => win.removeEventListener("keydown", onKeyDown, true);
}
