import { defineRpc, defineSubscription } from "@getpaseo/plugin";
import { z } from "zod";

/** Which daemon this installation runs on, so the client can route per host. */
export const whoamiRpc = defineRpc({
  name: "hotkeys.whoami",
  input: z.object({}),
  output: z.object({ serverId: z.string(), label: z.string() }),
});

/** Prototype diagnostics: the client has no console we can read, so it reports to the plugin log. */
export const debugRpc = defineRpc({
  name: "hotkeys.debug",
  input: z.object({ event: z.string(), data: z.record(z.string(), z.unknown()).optional() }),
  output: z.object({ ok: z.boolean() }),
});

export const markUnreadRpc = defineRpc({
  name: "hotkeys.mark-unread",
  input: z.object({ workspaceId: z.string() }),
  output: z.object({ ok: z.boolean() }),
});

/** Streams the stored binding overrides: once on subscribe, then after every save. */
export const bindingsWatch = defineSubscription({
  name: "hotkeys.bindings.watch",
  input: z.object({}),
  event: z.object({ bindings: z.record(z.string(), z.string()) }),
});
