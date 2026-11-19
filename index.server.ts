import type { PluginServerContext } from "@getpaseo/plugin/server";
import { closeDaemon, markWorkspaceUnread } from "./server/mark-unread";
import { bindingsWatch, debugRpc, markUnreadRpc, whoamiRpc } from "./shared/rpc";
import { keySettings } from "./shared/settings";

export default function contribute(server: PluginServerContext) {
  const settings = server.registerSettings(keySettings);
  console.log(`[hotkeys] server up, PASEO_HOME=${process.env.PASEO_HOME ?? "(unset, using ~/.paseo)"}`);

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

  // Synchronous on purpose: a handler whose promise resolves closes the subscription.
  server.handle(bindingsWatch, (_input, { push, signal }) => {
    const off = settings.subscribe((next) => {
      if (next.status === "ready") void push({ bindings: next.values.bindings });
    });
    signal.addEventListener("abort", off, { once: true });
    void settings.read().then((current) => {
      if (current.status === "ready" && !signal.aborted) void push({ bindings: current.values.bindings });
    });
  });

  return async () => {
    await closeDaemon();
  };
}
