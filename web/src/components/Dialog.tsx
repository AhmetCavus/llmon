import { useEffect, useRef, useState, type ReactNode } from "react";
import { useDockHost } from "../lib/assistant";
import { usePreferences } from "../lib/preferences";
import { Icon } from "./Icon";

/**
 * A modal dialog. It closes on Esc, its close button or its own actions, never on a click
 * beside it, so nothing it shows is lost by accident. With `assistant`, the assistant dock
 * is shown inside it and stays usable while it is open. `full` covers the whole viewport, as
 * Focus does.
 */
export function Dialog({
  title,
  icon,
  onClose,
  children,
  wide = false,
  full = false,
  assistant = false,
}: {
  title: string;
  /** A decorative icon before the title. */
  icon?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
  full?: boolean;
  assistant?: boolean;
}) {
  const { copy } = usePreferences();
  const dialog = useRef<HTMLDialogElement>(null);
  const [element, setElement] = useState<HTMLDialogElement | null>(null);
  useDockHost(element, assistant);
  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) {
      element.showModal();
    }
    setElement(element);
    return () => element?.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className={`modal ${wide ? "modal-wide" : ""} ${full ? "modal-full" : ""} ${assistant ? "modal-assistant" : ""}`}
      onCancel={(event) => {
        // React also reports Esc in a dialog opened inside this one; that closes only itself.
        const isOwn = event.target === event.currentTarget;
        if (isOwn) {
          event.preventDefault();
          onClose();
        }
      }}
      aria-label={title}
    >
      <div>
        <header className="part">
          <h2 className={icon ? "with-icon" : undefined}>
            {icon}
            {title}
          </h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label={copy.common.close}
          >
            <Icon name="close" />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

export function confirmAction(message: string): boolean {
  return window.confirm(message);
}
