import { getPaseoClient, useHosts, type PluginScreenProps } from "@getpaseo/plugin/client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { getWindow, type KeyEventLike } from "../dom";
import { openNewWorkspaceOn } from "../new-workspace";

type Hosts = ReturnType<typeof useHosts>;

/** Most recently active visible workspace on a host. */
async function latestWorkspace(serverId: string): Promise<string | null> {
  const { entries } = await getPaseoClient(serverId).workspaces.list();
  const visible = entries.filter((ws) => !ws.background && !ws.internal && !ws.archivingAt);
  const time = (ws: (typeof visible)[number]) => Date.parse(ws.activityAt ?? ws.createdAt ?? "") || 0;
  visible.sort((a, b) => time(b) - time(a));
  return visible[0]?.id ?? null;
}

export function HostScreen({ theme, params, navigation }: PluginScreenProps) {
  const hosts: Hosts = useHosts();
  const fromServer = params.serverId ?? null;
  const fromWorkspace = params.workspaceId ?? null;
  const [index, setIndex] = useState(() => Math.max(0, hosts.findIndex((h) => h.serverId === fromServer)));
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const back = () => {
    if (fromServer && fromWorkspace) navigation?.openWorkspace({ workspaceId: fromWorkspace, serverId: fromServer });
  };

  /** Picking a host means "start a new conversation there": land on one of its workspaces, then Cmd+N. */
  const choose = async (host: Hosts[number]) => {
    if (busy) return;
    if (host.status !== "online") {
      setError(`${host.label} 当前 ${host.status}, 连上后再切`);
      return;
    }
    setBusy(host.serverId);
    setError(null);
    try {
      const workspaceId =
        host.serverId === fromServer && fromWorkspace ? fromWorkspace : await latestWorkspace(host.serverId);
      if (!workspaceId) throw new Error(`${host.label} 上还没有 workspace, 先在侧边栏为它打开一个项目`);
      navigation?.openWorkspace({ workspaceId, serverId: host.serverId });
      await openNewWorkspaceOn(host.serverId, workspaceId);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(null);
    }
  };

  // Keyboard: 1-9 picks, ↑/↓ move, Enter opens, Esc goes back. Web/desktop only.
  const latest = useRef({ hosts, index, choose, back });
  latest.current = { hosts, index, choose, back };
  useEffect(() => {
    const win = getWindow();
    if (!win) return;
    const onKey = (event: KeyEventLike) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const { hosts: list, index: at, choose: pick, back: leave } = latest.current;
      const digit = /^Digit([1-9])$/.exec(event.code);
      let handled = true;
      if (digit && Number(digit[1]) <= list.length) void pick(list[Number(digit[1]) - 1]);
      else if (event.code === "ArrowDown") setIndex(Math.min(list.length - 1, at + 1));
      else if (event.code === "ArrowUp") setIndex(Math.max(0, at - 1));
      else if (event.code === "Enter" && list[at]) void pick(list[at]);
      else if (event.code === "Escape") leave();
      else handled = false;
      if (handled) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    win.addEventListener("keydown", onKey, true);
    return () => win.removeEventListener("keydown", onKey, true);
  }, []);

  const styles = useMemo(
    () => ({
      screen: { flex: 1, padding: 24, gap: 8, backgroundColor: theme.colors.surface0 },
      hint: { color: theme.colors.foregroundMuted, fontSize: 13, marginBottom: 8 },
      row: {
        flexDirection: "row" as const,
        alignItems: "center" as const,
        gap: 12,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 8,
        maxWidth: 560,
      },
      selected: { backgroundColor: theme.colors.surface2 },
      key: { color: theme.colors.foregroundMuted, width: 16, fontVariant: ["tabular-nums" as const] },
      label: { color: theme.colors.foreground, fontSize: 15, flex: 1 },
      status: { fontSize: 12 },
      error: { color: theme.colors.statusDanger, marginTop: 8 },
    }),
    [theme],
  );
  const statusColor = (status: string) =>
    status === "online" ? theme.colors.statusSuccess : status === "connecting" ? theme.colors.statusWarning : theme.colors.foregroundMuted;

  return (
    <View style={styles.screen}>
      <Text style={styles.hint}>1–9 直接选 · ↑↓ 移动 · Enter 在该 host 上新建对话 (沿用它最近活动的项目) · Esc 返回</Text>
      {hosts.map((host, i) => (
        <Pressable
          key={host.serverId}
          accessibilityRole="button"
          style={[styles.row, i === index ? styles.selected : null]}
          onPress={() => void choose(host)}
        >
          <Text style={styles.key}>{i < 9 ? i + 1 : ""}</Text>
          <Text style={styles.label}>
            {host.label}
            {host.serverId === fromServer ? "  (当前)" : ""}
          </Text>
          <Text style={[styles.status, { color: statusColor(host.status) }]}>
            {busy === host.serverId ? "打开中…" : host.status}
          </Text>
        </Pressable>
      ))}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}
