import type { PluginServerContext } from "@getpaseo/plugin/server";
import { closeDaemon, markWorkspaceUnread } from "./server/mark-unread";
import { debugRpc, markUnreadRpc, whoamiRpc } from "./shared/rpc";

export default function contribute(server: PluginServerContext) {
  server.handle(whoamiRpc, async (_input, { paseo }) => {
    const { self } = await paseo.hosts.list();
    console.log(`[hotkeys] client installed against ${self.serverId}`);
    return { serverId: self.serverId, label: self.label };
  });

  server.handle(debugRpc, ({ event, data }) => {
    console.log(`[hotkeys] ${event} ${data ? JSON.stringify(data) : ""}`);
    return { ok: true };
  });

  server.handle(markUnreadRpc, async ({ workspaceId }) => {
    await markWorkspaceUnread(workspaceId);
    console.log(`[hotkeys] marked unread ${workspaceId}`);
    return { ok: true };
  });

  return async () => {
    await closeDaemon();
  };
}
