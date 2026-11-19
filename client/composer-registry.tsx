import { useComposer, type PluginComposer, type PluginComposerItemProps } from "@getpaseo/plugin/client";
import { useEffect, useRef } from "react";
import { View } from "react-native";

/**
 * Drafts and the New workspace screen cannot be reached through client.composers(); only an item
 * mounted inside them sees their composer. This invisible item records every mounted composer with
 * its host and DOM node, so a hotkey can pick the one on screen.
 */
interface Entry {
  composer: PluginComposer;
  hostId: string;
  node: unknown;
  mountedAt: number;
}

const REGISTRY_KEY = "__paseoHotkeysComposers__";

function registry(): Set<Entry> {
  const scope = globalThis as unknown as Record<string, Set<Entry> | undefined>;
  return (scope[REGISTRY_KEY] ??= new Set());
}

export function ComposerProbe({ host }: PluginComposerItemProps) {
  const composer = useComposer();
  const node = useRef<View>(null);
  const entry = useRef<Entry>({ composer, hostId: host.id, node: null, mountedAt: Date.now() });
  entry.current.composer = composer;
  entry.current.hostId = host.id;

  useEffect(() => {
    const current = entry.current;
    current.node = node.current;
    registry().add(current);
    return () => {
      registry().delete(current);
    };
  }, []);

  // Absolutely positioned and zero-sized: takes no room in the composer toolbar.
  return <View ref={node} pointerEvents="none" style={{ position: "absolute", width: 0, height: 0 }} />;
}

interface DomNode {
  isConnected?: boolean;
  parentElement?: DomNode | null;
  contains?(other: unknown): boolean;
  getBoundingClientRect?(): { width: number; height: number; top: number; left: number };
  getClientRects?(): { length: number };
}

function onScreen(node: DomNode | null): boolean {
  if (!node?.isConnected || !node.getClientRects || node.getClientRects().length === 0) return false;
  const win = globalThis as unknown as { innerWidth?: number; innerHeight?: number };
  const rect = node.getBoundingClientRect?.();
  if (!rect || win.innerWidth === undefined || win.innerHeight === undefined) return true;
  return rect.left >= 0 && rect.top >= 0 && rect.left <= win.innerWidth && rect.top <= win.innerHeight;
}

/** How many levels up from `node` an ancestor contains the focused element; Infinity if none. */
function distanceToFocus(node: DomNode | null): number {
  const doc = (globalThis as unknown as { document?: { activeElement?: unknown } }).document;
  const focused = doc?.activeElement;
  if (!focused) return Infinity;
  let current = node;
  for (let depth = 0; current && depth < 40; depth += 1) {
    if (current.contains?.(focused)) return depth;
    current = current.parentElement ?? null;
  }
  return Infinity;
}

/** The composer on screen nearest the focused element; ties go to the newest. */
export function visibleComposer(): { composer: PluginComposer; hostId: string } | null {
  const candidates = [...registry()].filter((entry) => onScreen(entry.node as DomNode | null));
  if (candidates.length === 0) return null;
  candidates.sort(
    (a, b) =>
      distanceToFocus(a.node as DomNode | null) - distanceToFocus(b.node as DomNode | null) ||
      b.mountedAt - a.mountedAt,
  );
  return { composer: candidates[0].composer, hostId: candidates[0].hostId };
}

interface QueryableNode extends DomNode {
  querySelectorAll?(selector: string): ArrayLike<QueryableNode>;
  click?(): void;
}

/**
 * The element matching `selector` inside the composer on screen: walk up from that composer's probe
 * until an ancestor contains a match. Falls back to any on-screen match nearest the focus.
 */
export function findInVisibleComposer(selector: string): QueryableNode | null {
  const candidates = [...registry()].filter((entry) => onScreen(entry.node as DomNode | null));
  candidates.sort(
    (a, b) =>
      distanceToFocus(a.node as DomNode | null) - distanceToFocus(b.node as DomNode | null) ||
      b.mountedAt - a.mountedAt,
  );
  for (const entry of candidates) {
    let current = entry.node as QueryableNode | null;
    for (let depth = 0; current && depth < 15; depth += 1) {
      const matches = current.querySelectorAll?.(selector);
      const visible = matches ? Array.from(matches).filter((node) => onScreen(node)) : [];
      if (visible.length > 0) return visible[0];
      current = (current.parentElement as QueryableNode | null) ?? null;
    }
  }
  const doc = (globalThis as unknown as { document?: QueryableNode }).document;
  const all = doc?.querySelectorAll ? Array.from(doc.querySelectorAll(selector)).filter((node) => onScreen(node)) : [];
  all.sort((a, b) => distanceToFocus(a) - distanceToFocus(b));
  return all[0] ?? null;
}

export function registeredComposerCount(): number {
  return registry().size;
}
