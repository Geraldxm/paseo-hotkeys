import type { PluginClientContext } from "@getpaseo/plugin/client";
import { markUnreadRpc } from "./shared/rpc";
import { HOST_SCREEN, KEYS_SETTINGS, RENAME_SCREEN, runAction } from "./client/actions";
import { ComposerProbe } from "./client/composer-registry";
import { createKeyListener, registerInstall, type Install } from "./client/hub";
import { HostScreen } from "./client/screens/host";
import { KeysSettings } from "./client/screens/keys-settings";
import { RenameScreen } from "./client/screens/rename";

export default function contribute(client: PluginClientContext) {
  const removers: Array<() => void> = [];

  removers.push(client.addScreen({ id: RENAME_SCREEN, title: "重命名 workspace", Component: RenameScreen }));
  removers.push(client.addScreen({ id: HOST_SCREEN, title: "切换 host", Component: HostScreen }));
  removers.push(client.addSettingsScreen({ id: KEYS_SETTINGS, title: "快捷键", icon: "Keyboard", Component: KeysSettings }));

  // Invisible item inside every composer, so hotkeys also reach drafts and the New workspace screen.
  removers.push(client.addComposerItem({ id: "hotkeys-probe", Component: ComposerProbe }));

  // Command Center entries: work on every platform, including phones without a key listener.
  removers.push(
    client.addCommandCenterItem({
      id: "rename-workspace",
      title: "Hotkeys: 重命名 workspace",
      icon: "Pencil",
      keywords: ["rename", "title", "hotkeys"],
      context: "workspace",
      onSelect({ workspace, openScreen }) {
        openScreen({ screenId: RENAME_SCREEN, params: { serverId: workspace.hostId, workspaceId: workspace.id } });
      },
    }),
  );
  removers.push(
    client.addCommandCenterItem({
      id: "mark-unread",
      title: "Hotkeys: 标为未读",
      icon: "MailOpen",
      keywords: ["unread", "attention", "hotkeys"],
      context: "workspace",
      async onSelect({ workspace, rpc }) {
        await rpc(markUnreadRpc, { workspaceId: workspace.id });
      },
    }),
  );
  removers.push(
    client.addCommandCenterItem({
      id: "switch-host",
      title: "Hotkeys: 切换 host",
      icon: "Server",
      keywords: ["host", "server", "daemon", "hotkeys"],
      context: "workspace",
      onSelect({ workspace, openScreen }) {
        openScreen({ screenId: HOST_SCREEN, params: { serverId: workspace.hostId, workspaceId: workspace.id } });
      },
    }),
  );
  removers.push(
    client.addCommandCenterItem({
      id: "keys-settings",
      title: "Hotkeys: 快捷键设置",
      icon: "Keyboard",
      keywords: ["shortcut", "keybinding", "hotkeys"],
      context: "global",
      onSelect({ openSettings }) {
        openSettings(KEYS_SETTINGS);
      },
    }),
  );

  const install: Install = { client, serverId: null, overrides: {}, run: runAction, attach: createKeyListener };
  removers.push(registerInstall(install));

  return () => {
    for (const remove of removers.reverse()) remove();
  };
}
