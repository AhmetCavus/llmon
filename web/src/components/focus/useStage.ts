import { useCallback, useEffect, useState } from "react";
import { readStored, writeStored } from "../../lib/storage";
import { OFFERED_THEMES } from "./films";
import type { FocusTheme } from "./themes";

const MOTION_KEY = "llmon-focus-motion";
const THEME_KEY = "llmon-focus-theme";

/**
 * What the background answers: a surge of light for the timer, and a shooting star for a step or
 * a card. The films answer with a larger and a smaller swell of their light.
 */
export type AuroraCue = { kind: "surge" | "meteor"; id: number };

/**
 * The state of the dark stage behind Focus and the quiz: the theme, the last cue for
 * it, and whether it moves. The learner's choice counts, before it the system's reduced motion.
 */
export function useStage() {
  const [theme, setTheme] = useState<FocusTheme>(
    () => OFFERED_THEMES.find((name) => name === readStored(THEME_KEY)) ?? "aurora",
  );
  const [cue, setCue] = useState<AuroraCue | null>(null);
  const [chosen, setChosen] = useState(() => readStored(MOTION_KEY));
  const [isReduced, setReduced] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const follow = () => setReduced(query.matches);
    query.addEventListener("change", follow);
    return () => query.removeEventListener("change", follow);
  }, []);
  const moving = chosen === null ? !isReduced : chosen === "on";
  const signal = useCallback(
    (kind: AuroraCue["kind"]) => setCue((last) => ({ kind, id: (last?.id ?? 0) + 1 })),
    [],
  );
  const toggleMotion = () => {
    const next = moving ? "off" : "on";
    setChosen(next);
    writeStored(MOTION_KEY, next);
  };
  /** Switches to the next background and says which one it is. */
  const nextTheme = () => {
    const following = OFFERED_THEMES[(OFFERED_THEMES.indexOf(theme) + 1) % OFFERED_THEMES.length]!;
    setTheme(following);
    writeStored(THEME_KEY, following);
    // What the last theme answered is over; the next one must not repeat it.
    setCue(null);
    return following;
  };
  return { theme, nextTheme, cue, signal, moving, toggleMotion };
}
