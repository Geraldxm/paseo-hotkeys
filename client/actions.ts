import type { HotkeyAction } from "../shared/bindings";
import { markUnreadRpc } from "../shared/rpc";
import { stepEffort, stepModel } from "./composer-actions";
import type { ActiveContext } from "./context";
import { debug, installOn, type Install } from "./hub";

export const RENAME_SCREEN = "rename";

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
