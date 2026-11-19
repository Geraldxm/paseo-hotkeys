import { getPaseoClient, type PluginComposer } from "@getpaseo/plugin/client";
import { registeredComposerCount, visibleComposer } from "./composer-registry";
import type { ActiveContext } from "./context";
import { debug, type Install } from "./hub";

type Models = NonNullable<Awaited<ReturnType<ReturnType<typeof getPaseoClient>["providers"]["listModels"]>>["models"]>;
type Model = Models[number];

interface Target {
  composer: PluginComposer;
  /** Host whose model catalog applies; null means the host on screen. */
  hostId: string | null;
}

/**
 * A running agent's tab is reachable by reference. Drafts and the New workspace screen are not,
 * so fall back to the composer item registered inside them.
 */
function targetComposer(install: Install): Target | null {
  const focused = install.client.composers({ focused: true })[0];
  if (focused) return { composer: focused, hostId: null };
  return visibleComposer();
}

async function catalog(install: Install, hostId: string | null, provider: string): Promise<Models> {
  const api = hostId ? getPaseoClient(hostId) : install.client.paseo;
  const result = await api.providers.listModels(provider);
  if (result.error) throw new Error(`listModels(${provider}): ${result.error}`);
  return (result.models ?? []).filter((model) => model.isSelectable !== false);
}

/** The picker may show an alias until the catalog loads, so match aliases too. */
function findModel(models: Models, id: string | null): Model | undefined {
  if (!id) return undefined;
  return models.find((model) => model.id === id || (model.aliases ?? []).includes(id));
}

/** Steps one place without wrapping; null at either end. A current item outside the list enters at the near end. */
function step<T>(list: readonly T[], index: number, direction: 1 | -1): T | null {
  if (list.length === 0) return null;
  if (index < 0) return direction === 1 ? list[0] : list[list.length - 1];
  const target = index + direction;
  return target >= 0 && target < list.length ? list[target] : null;
}

export async function stepModel(install: Install, ctx: ActiveContext, direction: 1 | -1) {
  const target = targetComposer(install);
  const composer = target?.composer;
  const provider = composer?.agent.provider;
  if (!target || !composer || !provider) {
    debug("model-skipped", {
      reason: composer ? "composer has no provider yet" : "no composer on screen",
      registered: registeredComposerCount(),
    });
    return;
  }
  const hostId = target.hostId ?? ctx.serverId;
  const models = await catalog(install, hostId, provider);
  // Same order as Paseo's model picker.
  const order = models.map((model) => model.id);
  const current = findModel(models, composer.agent.model)?.id ?? composer.agent.model ?? "";
  const next = step(order, order.indexOf(current), direction);
  if (!next) {
    debug("model-at-end", { provider, model: current, direction });
    return;
  }
  await composer.setModel(next);
  debug("model", { provider, from: current, to: next, context: composer.context });
}

export async function stepEffort(install: Install, ctx: ActiveContext, direction: 1 | -1) {
  const target = targetComposer(install);
  const composer = target?.composer;
  const provider = composer?.agent.provider;
  if (!target || !composer || !provider) {
    debug("effort-skipped", {
      reason: composer ? "composer has no provider yet" : "no composer on screen",
      registered: registeredComposerCount(),
    });
    return;
  }
  const hostId = target.hostId ?? ctx.serverId;
  const model = findModel(await catalog(install, hostId, provider), composer.agent.model);
  const options = model?.thinkingOptions ?? [];
  if (!model || options.length < 2) {
    debug("effort-skipped", { reason: "model has fewer than two effort levels", model: composer.agent.model });
    return;
  }
  const current = composer.agent.thinking ?? model.defaultThinkingOptionId ?? null;
  const next = step(options, options.findIndex((option) => option.id === current), direction);
  if (!next) {
    debug("effort-at-end", { model: model.id, effort: current, direction });
    return;
  }
  await composer.setThinking(next.id);
  debug("effort", { model: model.id, from: current, to: next.id, context: composer.context });
}
