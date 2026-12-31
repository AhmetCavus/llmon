import { OFFERED_SOUNDS, type AmbientSound } from "../../lib/sound/loops";

/** The backgrounds of Focus in the order of the next button; the first is the default. */
export const FOCUS_THEMES = [
  "aurora",
  "mountains",
  "monsoon",
  "deepSea",
  "campfire",
  "lake",
  "steppe",
  "waterfall",
] as const;
export type FocusTheme = (typeof FOCUS_THEMES)[number];
/** The backgrounds shown by `FocusFilm`; the aurora has its own component. */
export type FilmTheme = Exclude<FocusTheme, "aurora">;

/** The films Kling AI generated, which a note has to say; the other films are real footage. */
const GENERATED_FILMS: readonly FocusTheme[] = [
  "mountains",
  "monsoon",
  "deepSea",
  "campfire",
  "steppe",
];
export const isGenerated = (theme: FocusTheme) => GENERATED_FILMS.includes(theme);

/** The sound that belongs to a background. */
const THEME_SOUNDS: Record<FocusTheme, AmbientSound> = {
  aurora: "aurora",
  mountains: "mountains",
  monsoon: "monsoon",
  deepSea: "deepSea",
  campfire: "campfire",
  lake: "lake",
  steppe: "steppe",
  waterfall: "waterfall",
};
/** What plays instead when this build lacks the recording. */
const STAND_INS: Partial<Record<AmbientSound, AmbientSound>> = {
  monsoon: "rain",
  deepSea: "waves",
  campfire: "summerNight",
  steppe: "mountains",
};

/** The sound that starts when the learner switches to a background. */
export function soundOf(theme: FocusTheme): AmbientSound {
  const sound = THEME_SOUNDS[theme];
  return OFFERED_SOUNDS.includes(sound) ? sound : (STAND_INS[sound] ?? sound);
}
