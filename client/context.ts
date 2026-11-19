import { getWindow } from "./dom";

export interface ActiveContext {
  /** Host whose route is on screen, from /h/<serverId>/... */
  serverId: string | null;
  /** Workspace on screen, from /h/<serverId>/workspace/<workspaceId> */
  workspaceId: string | null;
  path: string;
}

/**
 * The plugin API exposes no "active workspace" outside Command Center callbacks, so read the
 * app route. Expo Router keeps the route in location.pathname on web and in Electron.
 */
export function activeContext(): ActiveContext {
  const location = getWindow()?.location;
  const path = location?.pathname ?? "";
  const match = path.match(/^\/h\/([^/]+)(?:\/workspace\/([^/]+))?/);
  return {
    serverId: match?.[1] ? decodeURIComponent(match[1]) : null,
    workspaceId: match?.[2] ? decodeURIComponent(match[2]) : null,
    path: location?.href ?? path,
  };
}
