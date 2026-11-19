import { useSettings, type PluginSurfaceProps } from "@getpaseo/plugin/client";
import { SettingsAction, SettingsCard, SettingsRow, SettingsSection } from "@getpaseo/plugin/client/ui";
import { useEffect, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { DEFAULT_BINDINGS, type HotkeyAction } from "../../shared/bindings";
import { effectiveBindings, keySettings } from "../../shared/settings";
import { getWindow, isMac, type KeyEventLike } from "../dom";
import { setRecording } from "../hub";
import { formatCombo, parseCombo } from "../keys";

const LABELS: Record<HotkeyAction, string> = {
  rename: "重命名 workspace",
  markUnread: "标为未读",
  effortPrev: "effort 降一档",
  effortNext: "effort 升一档",
  modelPrev: "上一个模型",
  modelNext: "下一个模型",
  openModelPicker: "打开模型选择器",
  switchHost: "切换 host",
};
const ORDER = Object.keys(DEFAULT_BINDINGS) as HotkeyAction[];
const MODIFIER_CODES = /^(Meta|Control|Alt|Shift|OS|CapsLock)/;

/** Turns a keydown into a stored spec, or null for a bare modifier / a combo with no modifier. */
function specFromEvent(event: KeyEventLike, mac: boolean): string | null {
  if (MODIFIER_CODES.test(event.code)) return null;
  const parts: string[] = [];
  if (mac ? event.metaKey : event.ctrlKey) parts.push("Mod");
  if (mac && event.ctrlKey) parts.push("Ctrl");
  if (!mac && event.metaKey) parts.push("Meta");
  if (event.altKey) parts.push("Alt");
  if (event.shiftKey) parts.push("Shift");
  // Without Cmd/Ctrl/Option the key would fire while typing in the composer.
  if (!parts.some((part) => part !== "Shift")) return null;
  return [...parts, event.code].join("+");
}

function label(spec: string, mac: boolean): string {
  if (!spec) return "未分配";
  const combo = parseCombo(spec, mac);
  return combo ? formatCombo(combo) : spec;
}

export function KeysSettings({ theme }: PluginSurfaceProps) {
  const settings = useSettings(keySettings);
  const mac = isMac();
  const [recording, setRecordingFor] = useState<HotkeyAction | null>(null);
  const [error, setError] = useState<string | null>(null);

  const overrides = settings.status === "ready" ? settings.values.bindings : {};
  const bindings = effectiveBindings(overrides);

  const save = async (next: Record<string, string>) => {
    if (settings.status !== "ready") return;
    const ok = await settings.save({ ...settings.values, bindings: next }, settings.revision);
    if (!ok) setError(settings.saveError ? String(settings.saveError) : "保存失败, 请重试");
  };

  // Recording: the next modified keydown becomes the combo. Paseo's own shortcuts are consumed
  // before this listener runs, so a combo Paseo already uses cannot be recorded at all.
  useEffect(() => {
    if (!recording) return;
    const win = getWindow();
    if (!win) return;
    setRecording(true);
    const onKey = (event: KeyEventLike) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.code === "Escape") return setRecordingFor(null);
      const spec = specFromEvent(event, mac);
      if (!spec) return;
      const clash = ORDER.find((action) => action !== recording && bindings[action] === spec);
      if (clash) {
        setError(`${label(spec, mac)} 已被「${LABELS[clash]}」使用`);
        return;
      }
      setError(null);
      setRecordingFor(null);
      const next = { ...overrides };
      if (spec === DEFAULT_BINDINGS[recording]) delete next[recording];
      else next[recording] = spec;
      void save(next);
    };
    win.addEventListener("keydown", onKey, true);
    return () => {
      win.removeEventListener("keydown", onKey, true);
      setRecording(false);
    };
    // bindings/overrides are read fresh on each recording session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recording]);

  const styles = useMemo(
    () => ({
      line: { flexDirection: "row" as const, gap: 8, alignItems: "center" as const },
      chip: {
        minWidth: 92,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: theme.colors.border,
        backgroundColor: theme.colors.surface1,
      },
      chipActive: { borderColor: theme.colors.accent },
      chipText: { color: theme.colors.foreground, textAlign: "center" as const, fontVariant: ["tabular-nums" as const] },
      link: { color: theme.colors.foregroundMuted, fontSize: 12, paddingHorizontal: 4 },
      error: { color: theme.colors.statusDanger, marginTop: 8 },
    }),
    [theme],
  );

  if (settings.status === "loading") return <Text style={styles.link}>读取中…</Text>;
  if (settings.status === "error") return <Text style={styles.error}>{String(settings.error)}</Text>;

  return (
    <View>
      <SettingsSection title="快捷键" info="点击按键框后按下新组合; Esc 取消. Paseo 内置快捷键已占用的组合录不进来.">
        <SettingsCard>
          {ORDER.map((action) => {
            const spec = bindings[action];
            const changed = action in overrides;
            return (
              <SettingsRow key={action} label={LABELS[action]} hint={changed ? `默认 ${label(DEFAULT_BINDINGS[action], mac)}` : undefined}>
                <View style={styles.line}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`修改 ${LABELS[action]} 的快捷键`}
                    style={[styles.chip, recording === action ? styles.chipActive : null]}
                    onPress={() => {
                      setError(null);
                      setRecordingFor(recording === action ? null : action);
                    }}
                  >
                    <Text style={styles.chipText}>{recording === action ? "按下组合…" : label(spec, mac)}</Text>
                  </Pressable>
                  {spec ? (
                    <Pressable accessibilityRole="button" onPress={() => void save({ ...overrides, [action]: "" })}>
                      <Text style={styles.link}>清除</Text>
                    </Pressable>
                  ) : null}
                  {changed ? (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => {
                        const next = { ...overrides };
                        delete next[action];
                        void save(next);
                      }}
                    >
                      <Text style={styles.link}>恢复默认</Text>
                    </Pressable>
                  ) : null}
                </View>
              </SettingsRow>
            );
          })}
        </SettingsCard>
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </SettingsSection>
      <SettingsSection title="重置">
        <SettingsCard>
          <SettingsAction label="全部恢复默认" actionLabel="重置" onPress={() => void save({})} />
        </SettingsCard>
      </SettingsSection>
    </View>
  );
}
