import type { HotkeyAction } from "../shared/bindings";
import { markUnreadRpc } from "../shared/rpc";
import { stepEffort, stepModel } from "./composer-actions";
import { findInVisibleComposer } from "./composer-registry";
import type { ActiveContext } from "./context";
import { debug, installOn, type Install } from "./hub";

export const RENAME_SCREEN = "rename";
export const HOST_SCREEN = "host";
export const KEYS_SETTINGS = "keys";

export async function runAction(action: HotkeyAction, install: Install, ctx: ActiveContext) {
  switch (action) {
    case "rename":
      return rename(install, ctx);
    case "markUnread":
      return markUnread(ctx);
    case "modelPrev":
      return stepModel(install, ctx, -1);
    case "modelNext":
      return stepModel(install, ctx, 1);
    case "effortPrev":
      return stepEffort(install, ctx, -1);
    case "effortNext":
      return stepEffort(install, ctx, 1);
    case "openModelPicker":
      return openModelPicker();
    case "switchHost":
      return switchHost(install, ctx);
    default:
      debug("not-implemented", { action });
  }
}

function rename(install: Install, ctx: ActiveContext) {
  if (!ctx.serverId || !ctx.workspaceId) {
    debug("rename-skipped", { reason: "no workspace on screen", path: ctx.path });
    return;
  }
  install.client.openScreen({
    screenId: RENAME_SCREEN,
    params: { serverId: ctx.serverId, workspaceId: ctx.workspaceId },
  });
}

async function markUnread(ctx: ActiveContext) {
  if (!ctx.workspaceId) {
    debug("mark-unread-skipped", { reason: "no workspace on screen", path: ctx.path });
    return;
  }
  // Mark-unread is not in the public plugin API; the daemon-side half of the copy installed on
  // that host does it. A host without this plugin cannot be served.
  const owner = installOn(ctx.serverId);
  if (!owner) {
    debug("mark-unread-skipped", { reason: "plugin not installed on this host", serverId: ctx.serverId });
    return;
  }
  await owner.client.rpc(markUnreadRpc, { workspaceId: ctx.workspaceId });
  debug("mark-unread-done", { workspaceId: ctx.workspaceId });
}

/** Plugins cannot change the app's host directly; a plugin screen with navigation opens a workspace on the target host. */
function switchHost(install: Install, ctx: ActiveContext) {
  const params: Record<string, string> = {};
  if (ctx.serverId) params.serverId = ctx.serverId;
  if (ctx.workspaceId) params.workspaceId = ctx.workspaceId;
  install.client.openScreen({ screenId: HOST_SCREEN, params });
}

/** Paseo's own picker is not in the plugin API; press its trigger (testID combined-model-selector). */
function openModelPicker() {
  const trigger = findInVisibleComposer('[data-testid="combined-model-selector"]');
  if (!trigger?.click) {
    debug("model-picker-skipped", { reason: "no model selector on screen" });
    return;
  }
  trigger.click();
  debug("model-picker", {});
}
