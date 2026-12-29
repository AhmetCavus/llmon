import type { FocusScene } from "../themes";

/** Each scene's shader, loaded when it is first shown. */
export const SCENES: Record<FocusScene, () => Promise<{ default: string }>> = {
  mountains: () => import("./mountains"),
  monsoon: () => import("./monsoon"),
  deepSea: () => import("./deepSea"),
  campfire: () => import("./campfire"),
};
