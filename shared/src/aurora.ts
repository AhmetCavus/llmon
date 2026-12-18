import type { SkillColor } from "./skills.js";

/** How many colours lie along the aurora behind Focus, whatever the number of goals. */
export const AURORA_STOPS = 8;

/**
 * Spreads a focus's colours over the aurora's stops, in order and as evenly as they fit, so
 * every colour shows. Without a colour it is lime, as everywhere for a session without a goal.
 */
export function auroraStops(colors: readonly SkillColor[]): SkillColor[] {
  return Array.from(
    { length: AURORA_STOPS },
    (_, stop) => colors[Math.floor((stop * colors.length) / AURORA_STOPS)] ?? "lime",
  );
}
