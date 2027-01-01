import { FOCUS_THEMES, type FilmTheme } from "./themes";

/**
 * The films and their stills that exist while building. They are not in the public repository
 * (see `assets/films/README.md`), so any of them can be missing.
 */
const FILES = import.meta.glob<string>("../../assets/films/*.{mp4,jpg}", {
  eager: true,
  query: "?url",
  import: "default",
});
const fileOf = (name: FilmTheme, type: "mp4" | "jpg") =>
  FILES[`../../assets/films/${name}.${type}`];

/** The addresses of a background's film and still, or null when this build has none. */
export function filmOf(name: FilmTheme): { video: string; still: string } | null {
  const video = fileOf(name, "mp4");
  const still = fileOf(name, "jpg");
  return video && still ? { video, still } : null;
}

/** The backgrounds this build can show: the aurora and every place whose film exists. */
export const OFFERED_THEMES = FOCUS_THEMES.filter(
  (theme) => theme === "aurora" || filmOf(theme) !== null,
);
