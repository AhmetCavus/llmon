import { useCallback, useEffect, useRef, useState } from "react";

/**
 * What Focus remembers for one session or free focus in this browser tab.
 * It never reaches the server; a reload restores it, another tab or device starts fresh.
 */
export type FocusTimerState = {
  /** Seconds left while paused or not started. */
  remaining: number;
  /** When a running timer reaches zero (ms since the epoch); null while paused. */
  endsAt: number | null;
};
/** What a free focus keeps besides, as it has no session until it is finished. */
export type FreeFocusRun = {
  /** The length the learner chose. */
  minutes: number;
  /** Seconds the timer ran before it was reset. */
  earlier: number;
  /** The notes and cards made in it. */
  noteIds: string[];
  cardIds: string[];
};
export type FocusState = { ticked: number[]; timer: FocusTimerState; free?: FreeFocusRun };
export type FreeFocusState = FocusState & { free: FreeFocusRun };

/** The length of a free focus opened by its address alone. */
const FREE_MINUTES = 25;

/** `id` is a session's id, or `freeFocusId` of a skill. */
const keyOf = (id: string) => `llmon.focus.${id}`;
export const freeFocusId = (skillId: string) => `free.${skillId}`;

function untouched(minutes: number): FocusState {
  return { ticked: [], timer: { remaining: minutes * 60, endsAt: null } };
}

function readState(id: string): FocusState | null {
  try {
    const stored = JSON.parse(window.sessionStorage.getItem(keyOf(id)) ?? "null");
    const isValid =
      stored &&
      Array.isArray(stored.ticked) &&
      typeof stored.timer?.remaining === "number" &&
      (stored.timer.endsAt === null || typeof stored.timer.endsAt === "number");
    return isValid ? stored : null;
  } catch {
    return null;
  }
}

function writeState(id: string, state: FocusState): void {
  try {
    window.sessionStorage.setItem(keyOf(id), JSON.stringify(state));
  } catch {
    // Storage can be full or blocked; Focus still works for this page view.
  }
}

/**
 * The tab's Focus state for a session or a free focus. A change is in session storage at once, so
 * nothing is lost when Focus is left right after it.
 */
export function useFocusState(id: string, start: () => FocusState) {
  const [state, show] = useState(start);
  const latest = useRef(state);
  const change = useCallback(
    (next: (current: FocusState) => FocusState) => {
      latest.current = next(latest.current);
      writeState(id, latest.current);
      show(latest.current);
    },
    [id],
  );
  return [state, change] as const;
}

/** What this tab knows of Focus on a session, else its timer untouched. */
export const sessionFocus = (sessionId: string, minutes: number): FocusState =>
  readState(sessionId) ?? untouched(minutes);

const isIds = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((entry) => typeof entry === "string");

/** The free focus on a skill that is not finished in this tab, or null. */
export function readFreeFocus(skillId: string): FreeFocusState | null {
  const state = readState(freeFocusId(skillId));
  const free = state?.free;
  const isValid =
    typeof free?.minutes === "number" &&
    typeof free.earlier === "number" &&
    isIds(free.noteIds) &&
    isIds(free.cardIds);
  return state && free && isValid ? { ...state, free } : null;
}

const newRun = (minutes: number): FreeFocusRun => ({
  minutes,
  earlier: 0,
  noteIds: [],
  cardIds: [],
});

/** The free focus of an address: the unfinished one, else one that waits to be started. */
export const freeFocus = (skillId: string): FocusState =>
  readFreeFocus(skillId) ?? { ...untouched(FREE_MINUTES), free: newRun(FREE_MINUTES) };

const running = (seconds: number): FocusTimerState => ({
  remaining: seconds,
  endsAt: Date.now() + seconds * 1000,
});

/** Begins a new free focus with its timer running, in place of one left unfinished. */
export function startFreeFocus(skillId: string, minutes: number): void {
  const timer = running(minutes * 60);
  writeState(freeFocusId(skillId), { ticked: [], timer, free: newRun(minutes) });
}

/** Lets the timer of an unfinished free focus go on. */
export function continueFreeFocus(skillId: string): void {
  const state = readFreeFocus(skillId);
  const isPausedTimer = state && state.timer.endsAt === null && state.timer.remaining > 0;
  if (isPausedTimer) {
    writeState(freeFocusId(skillId), { ...state, timer: running(state.timer.remaining) });
  }
}

/** Forgets a finished free focus. */
export function forgetFreeFocus(skillId: string): void {
  try {
    window.sessionStorage.removeItem(keyOf(freeFocusId(skillId)));
  } catch {
    // Without storage there is nothing to forget.
  }
}

/** The timer as it stands, stopped. */
export function paused(timer: FocusTimerState): FocusTimerState {
  return { remaining: secondsLeft(timer, Date.now()), endsAt: null };
}

/** Seconds the timer has run since it was last reset. */
export function secondsRun(timer: FocusTimerState, minutes: number): number {
  return Math.max(0, minutes * 60 - secondsLeft(timer, Date.now()));
}

/** The state with a changed timer; a free focus keeps the time that ran before a reset. */
export function withTimer(state: FocusState, timer: FocusTimerState): FocusState {
  const { free } = state;
  if (!free) {
    return { ...state, timer };
  }
  const isReset = timer.endsAt === null && timer.remaining === free.minutes * 60;
  const earlier = free.earlier + (isReset ? secondsRun(state.timer, free.minutes) : 0);
  return { ...state, timer, free: { ...free, earlier } };
}

/** Whole minutes spent on a free focus so far, also before a reset. */
export function minutesSpent({
  timer,
  free,
}: {
  timer: FocusTimerState;
  free: FreeFocusRun;
}): number {
  return Math.round((free.earlier + secondsRun(timer, free.minutes)) / 60);
}

/** Seconds left on a timer at `now`. */
export function secondsLeft(timer: FocusTimerState, now: number): number {
  return timer.endsAt === null
    ? timer.remaining
    : Math.max(0, Math.ceil((timer.endsAt - now) / 1000));
}

/**
 * Calls `onEnd` when a running timer reaches zero, whatever Focus shows at that moment. After a
 * reload that is at once if the time ran out meanwhile; `late` says by how many milliseconds.
 */
export function useTimerEnd(timer: FocusTimerState, onEnd: (late: number) => void) {
  const latest = useRef(onEnd);
  latest.current = onEnd;
  const { endsAt } = timer;
  useEffect(() => {
    if (endsAt === null) {
      return;
    }
    const wait = window.setTimeout(
      () => latest.current(Date.now() - endsAt),
      Math.max(0, endsAt - Date.now()),
    );
    return () => window.clearTimeout(wait);
  }, [endsAt]);
}

/** Whether a timer was started and now waits to be resumed; neither untouched nor finished. */
export function isPaused(timer: FocusTimerState, minutes: number): boolean {
  return timer.endsAt === null && timer.remaining > 0 && timer.remaining < minutes * 60;
}
