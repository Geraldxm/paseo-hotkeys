import { getPaseoClient, type PluginScreenProps } from "@getpaseo/plugin/client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";

export function RenameScreen({ theme, params, navigation }: PluginScreenProps) {
  const serverId = params.serverId ?? "";
  const workspaceId = params.workspaceId ?? "";
  const [title, setTitle] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const input = useRef<TextInput>(null);

  useEffect(() => {
    let cancelled = false;
    getPaseoClient(serverId)
      .workspaces.ref(workspaceId)
      .refresh()
      .then((workspace) => {
        if (cancelled) return;
        setTitle(workspace?.title ?? workspace?.name ?? "");
        setLoaded(true);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : String(err));
        setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [serverId, workspaceId]);

  useEffect(() => {
    if (loaded) input.current?.focus();
  }, [loaded]);

  const back = () => navigation?.openWorkspace({ workspaceId, serverId });

  const save = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const trimmed = title.trim();
      // An empty title restores the derived workspace name.
      await getPaseoClient(serverId).workspaces.ref(workspaceId).setTitle(trimmed ? trimmed : null);
      back();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
      setSaving(false);
    }
  };

  const styles = useMemo(
    () => ({
      screen: { flex: 1, padding: 24, gap: 12, backgroundColor: theme.colors.surface0 },
      label: { color: theme.colors.foregroundMuted, fontSize: 13 },
      input: {
        color: theme.colors.foreground,
        borderColor: theme.colors.border,
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 10,
        fontSize: 15,
        maxWidth: 560,
      },
      row: { flexDirection: "row" as const, gap: 8 },
      button: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, backgroundColor: theme.colors.accent },
      buttonText: { color: theme.colors.accentForeground },
      ghost: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, backgroundColor: theme.colors.surface2 },
      ghostText: { color: theme.colors.foreground },
      error: { color: theme.colors.statusDanger },
    }),
    [theme],
  );

  return (
    <View style={styles.screen}>
      <Text style={styles.label}>Workspace title · Enter to save · Esc to cancel · empty restores the default</Text>
      <TextInput
        ref={input}
        style={styles.input}
        value={title}
        editable={loaded && !saving}
        onChangeText={setTitle}
        onSubmitEditing={() => void save()}
        onKeyPress={(event) => {
          if (event.nativeEvent.key === "Escape") back();
        }}
        selectTextOnFocus
        accessibilityLabel="Workspace title"
      />
      <View style={styles.row}>
        <Pressable accessibilityRole="button" style={styles.button} onPress={() => void save()}>
          <Text style={styles.buttonText}>{saving ? "Saving…" : "Save"}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" style={styles.ghost} onPress={back}>
          <Text style={styles.ghostText}>Cancel</Text>
        </Pressable>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}
