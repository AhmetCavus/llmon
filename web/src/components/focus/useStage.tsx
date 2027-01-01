import { useCallback, useEffect, useState } from "react";
import { usePreferences } from "../../lib/preferences";
import { readStored, writeStored } from "../../lib/storage";
import { DialogAction } from "../Dialog";

const MOTION_KEY = "llmon-focus-motion";

/** What the aurora answers: a surge of light for the timer, a shooting star for a step or card. */
export type AuroraCue = { kind: "surge" | "meteor"; id: number };

/**
 * The state of the dark stage behind Focus and the quiz: the last cue for the aurora, and
 * whether it moves. The learner's choice counts, before it the system's reduced motion.
 */
export function useStage() {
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
  return { cue, signal, moving, toggleMotion };
}

/** Turns the motion of the aurora on or off, in the header of Focus and the quiz. */
export function MotionAction({ moving, onToggle }: { moving: boolean; onToggle: () => void }) {
  const { copy } = usePreferences();
  return (
    <DialogAction
      icon={moving ? "motion" : "motionOff"}
      label={moving ? copy.focus.motionOff : copy.focus.motionOn}
      onClick={onToggle}
    />
  );
}
