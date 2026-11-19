import type { PluginClientContext } from "@getpaseo/plugin/client";
import { markUnreadRpc } from "./shared/rpc";
import { RENAME_SCREEN, runAction } from "./client/actions";
import { createKeyListener, registerInstall, type Install } from "./client/hub";
import { RenameScreen } from "./client/screens/rename";

export default function contribute(client: PluginClientContext) {
  const removers: Array<() => void> = [];

  removers.push(client.addScreen({ id: RENAME_SCREEN, title: "Rename workspace", Component: RenameScreen }));

  // Command Center fallbacks: work on every platform, including phones without a key listener.
  removers.push(
    client.addCommandCenterItem({
      id: "rename-workspace",
      title: "Hotkeys: Rename workspace (⌘⌥R)",
      icon: "Pencil",
      keywords: ["rename", "title"],
      context: "workspace",
      onSelect({ workspace, openScreen }) {
        openScreen({ screenId: RENAME_SCREEN, params: { serverId: workspace.hostId, workspaceId: workspace.id } });
      },
    }),
  );
  removers.push(
    client.addCommandCenterItem({
      id: "mark-unread",
      title: "Hotkeys: Mark workspace unread (⌘⌥U)",
      icon: "MailOpen",
      keywords: ["unread", "attention"],
      context: "workspace",
      async onSelect({ workspace, rpc }) {
        await rpc(markUnreadRpc, { workspaceId: workspace.id });
      },
    }),
  );

  const install: Install = { client, serverId: null, run: runAction, attach: createKeyListener };
  removers.push(registerInstall(install));

  return () => {
    for (const remove of removers.reverse()) remove();
  };
}
