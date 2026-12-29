import type { AmbientSound } from "../../lib/sound/loops";

/** The backgrounds of Focus in the order of the next button; the first is the default. */
export const FOCUS_THEMES = ["aurora", "mountains", "monsoon", "deepSea", "campfire"] as const;
export type FocusTheme = (typeof FOCUS_THEMES)[number];
/** The backgrounds shown by `FocusFilm`; the aurora has its own component. */
export type FilmTheme = Exclude<FocusTheme, "aurora">;

/** The sound that belongs to a background; it starts when the learner switches to it. */
export const THEME_SOUNDS: Record<FocusTheme, AmbientSound> = {
  aurora: "aurora",
  mountains: "mountains",
  monsoon: "monsoon",
  deepSea: "waves",
  campfire: "campfire",
};
