import { useEffect, useState } from "react";

/**
 * What Focus remembers for one session in this browser tab: the ticked steps and the timer.
 * It never reaches the server; a reload restores it, another tab or device starts fresh.
 */
export type FocusTimerState = {
  /** Seconds left while paused or not started. */
  remaining: number;
  /** When a running timer reaches zero (ms since the epoch); null while paused. */
  endsAt: number | null;
};
export type FocusState = { ticked: number[]; timer: FocusTimerState };

const keyOf = (sessionId: string) => `llmon.focus.${sessionId}`;

function initial(minutes: number): FocusState {
  return { ticked: [], timer: { remaining: minutes * 60, endsAt: null } };
}

function read(sessionId: string, minutes: number): FocusState {
  try {
    const stored = JSON.parse(window.sessionStorage.getItem(keyOf(sessionId)) ?? "null");
    const isValid =
      stored &&
      Array.isArray(stored.ticked) &&
      typeof stored.timer?.remaining === "number" &&
      (stored.timer.endsAt === null || typeof stored.timer.endsAt === "number");
    return isValid ? stored : initial(minutes);
  } catch {
    return initial(minutes);
  }
}

/** The tab's Focus state for a session, saved to session storage on every change. */
export function useFocusState(sessionId: string, minutes: number) {
  const [state, setState] = useState(() => read(sessionId, minutes));
  useEffect(() => {
    try {
      window.sessionStorage.setItem(keyOf(sessionId), JSON.stringify(state));
    } catch {
      // Storage can be full or blocked; Focus still works for this page view.
    }
  }, [sessionId, state]);
  return [state, setState] as const;
}

/** Seconds left on a timer at `now`. */
export function secondsLeft(timer: FocusTimerState, now: number): number {
  return timer.endsAt === null
    ? timer.remaining
    : Math.max(0, Math.ceil((timer.endsAt - now) / 1000));
}

/** Whether a timer was started and now waits to be resumed; neither untouched nor finished. */
export function isPaused(timer: FocusTimerState, minutes: number): boolean {
  return timer.endsAt === null && timer.remaining > 0 && timer.remaining < minutes * 60;
}
