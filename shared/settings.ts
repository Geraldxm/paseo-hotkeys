import { defineSettings } from "@getpaseo/plugin";
import { z } from "zod";
import { DEFAULT_BINDINGS, type HotkeyAction } from "./bindings";

/**
 * Only overrides are stored: a missing key means the default combo, "" means unassigned.
 * Host scope: every client of this daemon shares the same bindings.
 */
export const keySettings = defineSettings({
  id: "keys",
  scope: "host",
  version: 1,
  schema: z.object({ bindings: z.record(z.string(), z.string()).default({}) }),
});

export function effectiveBindings(overrides: Record<string, string>): Record<HotkeyAction, string> {
  return { ...DEFAULT_BINDINGS, ...overrides } as Record<HotkeyAction, string>;
}
