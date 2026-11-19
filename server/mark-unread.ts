import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { createHostClient } from "@getpaseo/client/node";
import type { DaemonClient } from "@getpaseo/client/internal/daemon-client";

/**
 * Mark-unread is not on the plugin's PaseoApi (upstream #9622 is open, #9618 not planned), so open
 * a second connection to this machine's own daemon, authenticated the way the paseo CLI does it:
 * the listen address from $PASEO_HOME/paseo.pid plus the token in $PASEO_HOME/local-credential.
 */
function paseoHome(): string {
  return process.env.PASEO_HOME ?? join(homedir(), ".paseo");
}

function readListen(home: string): string {
  const lock = JSON.parse(readFileSync(join(home, "paseo.pid"), "utf8")) as { listen?: unknown };
  if (typeof lock.listen !== "string") throw new Error("paseo.pid has no listen address");
  return lock.listen;
}

function readCredential(home: string): string | undefined {
  try {
    const token = readFileSync(join(home, "local-credential"), "utf8").trim();
    return /^[A-Za-z0-9_-]{43}$/.test(token) ? token : undefined;
  } catch {
    return undefined;
  }
}

let client: DaemonClient | null = null;
let connecting: Promise<DaemonClient> | null = null;

async function daemon(): Promise<DaemonClient> {
  if (client) return client;
  connecting ??= (async () => {
    const home = paseoHome();
    const listen = readListen(home);
    const next = createHostClient(listen, {
      clientId: "paseo-hotkeys-plugin",
      clientType: "cli",
      localCredential: () => readCredential(home),
      reconnect: { enabled: true },
    });
    await next.connect();
    client = next;
    return next;
  })().finally(() => {
    connecting = null;
  });
  return connecting;
}

export async function markWorkspaceUnread(workspaceId: string): Promise<void> {
  await (await daemon()).markWorkspaceUnread(workspaceId);
}

export async function closeDaemon(): Promise<void> {
  const current = client;
  client = null;
  await current?.close();
}
