import { activeContext } from "./context";
import { getWindow, isMac } from "./dom";

/**
 * Plugins cannot open the New workspace screen for a host directly. Paseo's own Cmd+N
 * (workspace.new) opens /new for the active workspace's host and project, and its dispatcher
 * accepts synthetic events. So: wait until the route shows the target workspace, then press Cmd+N.
 * Caveat: if Cmd+N is rebound in Paseo's settings, this sends the default combo.
 */
export function openNewWorkspaceOn(serverId: string, workspaceId: string, timeoutMs = 4000): Promise<void> {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const tick = () => {
      const ctx = activeContext();
      if (ctx.serverId === serverId && ctx.workspaceId === workspaceId) {
        // Let the active-workspace store settle after the route renders.
        setTimeout(() => {
          pressNewWorkspace();
          resolve();
        }, 150);
        return;
      }
      if (Date.now() - started > timeoutMs) {
        reject(new Error(`等待切到 ${serverId} 超时`));
        return;
      }
      setTimeout(tick, 50);
    };
    tick();
  });
}

function pressNewWorkspace() {
  const win = getWindow() as unknown as { dispatchEvent(event: unknown): boolean } | null;
  const KeyboardEventCtor = (globalThis as unknown as { KeyboardEvent?: new (type: string, init: object) => unknown })
    .KeyboardEvent;
  if (!win || !KeyboardEventCtor) return;
  const mac = isMac();
  win.dispatchEvent(
    new KeyboardEventCtor("keydown", {
      key: "n",
      code: "KeyN",
      metaKey: mac,
      ctrlKey: !mac,
      bubbles: true,
      cancelable: true,
    }),
  );
}
