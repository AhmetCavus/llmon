import { useEffect, useRef, useState, type ReactNode } from "react";
import { useDockHost } from "../lib/assistant";
import { usePreferences } from "../lib/preferences";
import { Icon, type IconName } from "./Icon";

/**
 * A modal dialog. It closes on Esc, its close button or its own actions, never on a click
 * beside it, so nothing it shows is lost by accident. With `assistant`, the assistant dock
 * is shown inside it and stays usable while it is open. `full` covers the whole viewport, as
 * Focus does.
 *
 * The header holds the dialog's own actions (`DialogAction`) beside the close button and stays
 * visible while the content scrolls, with the steps of a wizard and the last error under it.
 */
export function Dialog({
  title,
  icon,
  onClose,
  actions,
  steps,
  error,
  children,
  wide = false,
  full = false,
  assistant = false,
}: {
  title: string;
  /** A decorative icon before the title. */
  icon?: ReactNode;
  onClose: () => void;
  /** The dialog's own actions as `DialogAction`s. */
  actions?: ReactNode;
  /** A `WizardNav` when the dialog's inputs are divided into steps. */
  steps?: ReactNode;
  /** Why the last action failed. */
  error?: ReactNode;
  children: ReactNode;
  wide?: boolean;
  full?: boolean;
  assistant?: boolean;
}) {
  const { copy } = usePreferences();
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const [element, setElement] = useState<HTMLDialogElement | null>(null);
  useDockHost(element, assistant);
  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) {
      element.showModal();
      // The browser would focus the first button, which may be the one that deletes.
      closeButton.current?.focus();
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
      onClose={(event) => {
        // Browsers close a dialog on a second Esc in a row even when the first was handled here.
        // While its owner still shows it, for example after "stay" was chosen, it opens again.
        const element = event.currentTarget;
        const isStillShown = event.target === element && element.isConnected && !element.open;
        if (isStillShown) {
          element.showModal();
          closeButton.current?.focus();
        }
      }}
      aria-label={title}
    >
      <div>
        <div className="dialog-head">
          <header className="part">
            <h2 className={icon ? "with-icon" : undefined}>
              {icon}
              {title}
            </h2>
            <div className="dialog-actions">
              {actions}
              <button
                ref={closeButton}
                type="button"
                className="icon-btn"
                onClick={onClose}
                aria-label={copy.common.close}
                title={copy.common.close}
              >
                <Icon name="close" />
              </button>
            </div>
          </header>
          {steps}
          {error && (
            <p className="alert error" role="alert">
              {error}
            </p>
          )}
        </div>
        {children}
      </div>
    </dialog>
  );
}

/** One of a dialog's own actions: an icon button in the header, named by its tooltip. */
export function DialogAction({
  icon,
  label,
  tone,
  form,
  onClick,
  disabled,
}: {
  icon: IconName;
  label: string;
  /** The button's role colour; outlined without one. */
  tone?: "primary" | "secondary" | "tertiary" | "success" | "destructive";
  /** The id of the form this action submits, instead of `onClick`. */
  form?: string;
  onClick?: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type={form ? "submit" : "button"}
      form={form}
      className={`btn dialog-action ${tone ?? ""}`}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
    >
      <Icon name={icon} />
    </button>
  );
}

export function confirmAction(message: string): boolean {
  return window.confirm(message);
}
