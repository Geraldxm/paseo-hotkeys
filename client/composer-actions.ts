import { getPaseoClient } from "@getpaseo/plugin/client";
import { FAVORITE_MODELS } from "../shared/bindings";
import type { ActiveContext } from "./context";
import { debug, type Install } from "./hub";

type Models = NonNullable<Awaited<ReturnType<ReturnType<typeof getPaseoClient>["providers"]["listModels"]>>["models"]>;
type Model = Models[number];

function focusedComposer(install: Install) {
  // The focused agent tab of the workspace on screen; empty for terminals, files, plugin screens.
  return install.client.composers({ focused: true })[0] ?? null;
}

async function catalog(install: Install, ctx: ActiveContext, provider: string): Promise<Models> {
  const api = ctx.serverId ? getPaseoClient(ctx.serverId) : install.client.paseo;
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
  const composer = focusedComposer(install);
  const provider = composer?.agent.provider;
  if (!composer || !provider) {
    debug("model-skipped", { reason: "no focused agent composer" });
    return;
  }
  const models = await catalog(install, ctx, provider);
  const configured = FAVORITE_MODELS[provider];
  const order = configured?.length
    ? configured.map((id) => findModel(models, id)?.id ?? id)
    : models.map((model) => model.id);
  const current = findModel(models, composer.agent.model)?.id ?? composer.agent.model ?? "";
  const target = step(order, order.indexOf(current), direction);
  if (!target) {
    debug("model-at-end", { provider, model: current, direction });
    return;
  }
  await composer.setModel(target);
  debug("model", { provider, from: current, to: target });
}

export async function stepEffort(install: Install, ctx: ActiveContext, direction: 1 | -1) {
  const composer = focusedComposer(install);
  const provider = composer?.agent.provider;
  if (!composer || !provider) {
    debug("effort-skipped", { reason: "no focused agent composer" });
    return;
  }
  const model = findModel(await catalog(install, ctx, provider), composer.agent.model);
  const options = model?.thinkingOptions ?? [];
  if (!model || options.length < 2) {
    debug("effort-skipped", { reason: "model has fewer than two effort levels", model: composer.agent.model });
    return;
  }
  const current = composer.agent.thinking ?? model.defaultThinkingOptionId ?? null;
  const target = step(options, options.findIndex((option) => option.id === current), direction);
  if (!target) {
    debug("effort-at-end", { model: model.id, effort: current, direction });
    return;
  }
  await composer.setThinking(target.id);
  debug("effort", { model: model.id, from: current, to: target.id });
}
