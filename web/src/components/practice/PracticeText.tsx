import type { KeyboardEvent, ReactNode } from "react";

/** Longer texts get a smaller size, so they fit the card. */
const LONG_TEXT = 90;

export const PracticeText = ({ children }: { children: string }) => (
  <span className={children.length > LONG_TEXT ? "practice-text is-long" : "practice-text"}>
    {children}
  </span>
);

/** A side of what is practised, under its name. */
export const PracticeSide = ({ label, children }: { label: string; children: ReactNode }) => (
  <span className="practice-side">
    <small>{label}</small>
    {children}
  </span>
);

export const hasModifier = (event: KeyboardEvent) =>
  event.ctrlKey || event.metaKey || event.altKey || event.shiftKey;
