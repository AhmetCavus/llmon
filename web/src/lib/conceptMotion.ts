import type { IconCue } from "@llmon/shared";
import { useEffect, useState, useSyncExternalStore } from "react";

/**
 * Which role, skill or knowledge item is open, and which icons have something to play. Kept
 * outside React's contexts, so a cue re-renders only the icons it is for.
 */

/** How long each movement takes; the keyframes in `app.css` use the same times. */
const LENGTHS = { idle: 1600, selected: 220, finished: 700, merged: 600 } as const;
/** Cues are gone right after the longest one, so an icon shown later plays nothing. */
const CUE_MS = 800;
/** Smaller icons never move on their own. */
const IDLE_SIZE = 32;

let cues: ReadonlyMap<string, IconCue> = new Map();
let selected: string | null = null;
let clearing: number | undefined;
const listeners = new Set<() => void>();
const announce = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** Plays the cues of a saved change on the icons that are on screen. */
export function publishCues(next: ReadonlyMap<string, IconCue>): void {
  if (next.size === 0) {
    return;
  }
  cues = next;
  window.clearTimeout(clearing);
  clearing = window.setTimeout(() => {
    cues = new Map();
    announce();
  }, CUE_MS);
  announce();
}

/** Marks a record as the open one while the calling dialog is shown. */
export function useSelectedConcept(id: string | null): void {
  useEffect(() => {
    if (!id) {
      return;
    }
    selected = id;
    announce();
    return () => {
      if (selected === id) {
        selected = null;
        announce();
      }
    };
  }, [id]);
}

export type ConceptMotion = {
  isSelected: boolean;
  playing: "idle" | "selected" | IconCue["kind"] | null;
  /** What joins a skill or role while `playing` is "merged". */
  part: "skill" | "knowledge";
};

/** The look and the one movement of a record's icon; without an id only the idle one. */
export function useConceptMotion(id: string | undefined, size: number): ConceptMotion {
  const cue = useSyncExternalStore(subscribe, () => (id ? cues.get(id) : undefined));
  const isSelected = useSyncExternalStore(subscribe, () => Boolean(id) && selected === id);
  const [playing, setPlaying] = useState<ConceptMotion["playing"]>(
    size >= IDLE_SIZE ? "idle" : null,
  );
  // A cue wins over the selection: opening a record never cuts short what it just finished.
  useEffect(() => {
    if (isSelected) {
      setPlaying((current) =>
        current === "finished" || current === "merged" ? current : "selected",
      );
    }
  }, [isSelected]);
  useEffect(() => {
    if (cue) {
      setPlaying(cue.kind);
    }
  }, [cue]);
  useEffect(() => {
    if (!playing) {
      return;
    }
    const timer = window.setTimeout(() => setPlaying(null), LENGTHS[playing] + 50);
    return () => window.clearTimeout(timer);
  }, [playing]);
  return { isSelected, playing, part: cue?.kind === "merged" ? cue.part : "knowledge" };
}
