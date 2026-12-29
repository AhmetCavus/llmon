/** The backgrounds of Focus in the order of the next button; the first is the default. */
export const FOCUS_THEMES = ["aurora", "mountains", "monsoon", "deepSea", "campfire"] as const;
export type FocusTheme = (typeof FOCUS_THEMES)[number];
/** The backgrounds drawn by `FocusScene`; the aurora has its own component. */
export type FocusScene = Exclude<FocusTheme, "aurora">;
