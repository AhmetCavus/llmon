/** Lets llmon open the shortcut overview that the shell owns ("help"). */
export const SHORTCUTS_EVENT = "llmon:shortcuts";

export function isTyping(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null;
  return Boolean(
    element &&
    (element.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(element.tagName)),
  );
}

/** Plain single-key shortcuts must never fire while typing, with modifiers, or under a dialog. */
export function isPlainShortcut(event: KeyboardEvent): boolean {
  return !(
    event.metaKey ||
    event.ctrlKey ||
    event.altKey ||
    isTyping(event.target) ||
    document.querySelector("dialog[open]")
  );
}
