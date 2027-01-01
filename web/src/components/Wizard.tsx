import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { usePreferences } from "../lib/preferences";
import { Icon } from "./Icon";

export type WizardStep<Id extends string> = { id: Id; title: string };
type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

const isInvalidControl = (element: Element): element is Control =>
  "validity" in element &&
  (element as Control).willValidate &&
  !(element as Control).validity.valid;

/**
 * The steps of a dialog that adds or edits a record. Every step can be opened at any time and
 * the record can be saved from each. All steps stay mounted (`WizardPanel`), so values, unsaved
 * rows and running suggestions survive a change of step.
 *
 * The browser cannot point at a field in a hidden step, so the form is `noValidate` and is
 * checked here: saving opens the step of the first invalid field and reports it there.
 */
export function useWizard<Id extends string>({
  steps,
  start,
  isNew,
}: {
  steps: readonly WizardStep<Id>[];
  /** The step to open with; the first one by default. */
  start?: Id;
  /** In a new record, Enter goes to the next step and saves only on the last one. */
  isNew: boolean;
}) {
  const formId = useId();
  const form = useRef<HTMLFormElement>(null);
  const [current, setCurrent] = useState<Id>(start ?? steps[0]!.id);
  /** What gets the focus once the current step is shown. */
  const [focus, setFocus] = useState<{ on: "panel" | "field" } | { on: Control } | null>(null);
  const index = steps.findIndex((step) => step.id === current);
  const isLast = index === steps.length - 1;

  useEffect(() => {
    if (!focus) {
      return;
    }
    setFocus(null);
    if (typeof focus.on !== "string") {
      focus.on.reportValidity();
      return;
    }
    const panel = form.current?.querySelector<HTMLElement>("[data-step]:not([hidden])");
    const field = panel?.querySelector<HTMLElement>("input, select, textarea");
    panel?.closest("dialog")?.scrollTo({ top: 0 });
    (focus.on === "field" && field ? field : panel)?.focus({ preventScroll: true });
  }, [focus]);

  const advance = useCallback(
    (from: Id, to: Id) => setCurrent((before) => (before === from ? to : before)),
    [],
  );

  function goTo(position: number, on: "panel" | "field") {
    const target = steps[position];
    if (target) {
      setCurrent(target.id);
      setFocus({ on });
    }
  }

  /** Whether the fields are valid, in one step or in all; opens and reports the first problem. */
  function check(only?: Id): boolean {
    const invalid = [...(form.current?.elements ?? [])].filter(isInvalidControl).find((control) => {
      const step = control.closest<HTMLElement>("[data-step]")?.dataset.step;
      return !only || step === only;
    });
    if (!invalid) {
      return true;
    }
    const step = invalid.closest<HTMLElement>("[data-step]")?.dataset.step;
    setCurrent((before) => (step as Id | undefined) ?? before);
    setFocus({ on: invalid });
    return false;
  }

  function next(on: "panel" | "field" = "panel") {
    if (check(current)) {
      goTo(index + 1, on);
    }
  }

  return {
    steps,
    current,
    index,
    isLast,
    next,
    back: () => goTo(index - 1, "panel"),
    open: (id: Id) =>
      goTo(
        steps.findIndex((step) => step.id === id),
        "panel",
      ),
    /** Goes from one step to another, unless the learner has left the first one meanwhile. */
    advance,
    /** Runs another way of saving, only when every step is valid. */
    submit: (save: () => void) => {
      if (check()) {
        save();
      }
    },
    /** The form's id, for the submit action in the dialog's header. */
    formId,
    /** The props of the `<form>`; `save` runs only when every step is valid. */
    formProps: (save: () => void) => ({
      id: formId,
      ref: form,
      noValidate: true,
      onSubmit: (event: FormEvent) => {
        event.preventDefault();
        if (check()) {
          save();
        }
      },
      onKeyDown: (event: KeyboardEvent) => {
        const isInput = event.target instanceof HTMLInputElement && event.target.type !== "file";
        const isEnter =
          event.key === "Enter" && !event.defaultPrevented && !event.nativeEvent.isComposing;
        const goesOn = isNew && !isLast && isEnter && isInput;
        if (goesOn) {
          event.preventDefault();
          next("field");
        }
      },
    }),
  };
}

export type Wizard<Id extends string> = ReturnType<typeof useWizard<Id>>;

/** The steps under a dialog's header: previous, each step by name, next. */
export function WizardNav<Id extends string>({ wizard }: { wizard: Wizard<Id> }) {
  const { copy } = usePreferences();
  const text = copy.common;
  return (
    <nav className="wizard-nav" aria-label={text.steps}>
      <button
        type="button"
        className="icon-btn"
        aria-label={text.previousStep}
        title={text.previousStep}
        disabled={wizard.index === 0}
        onClick={wizard.back}
      >
        <Icon name="back" />
      </button>
      <ol>
        {wizard.steps.map((step, index) => (
          <li key={step.id}>
            <button
              type="button"
              className="wizard-step"
              aria-current={step.id === wizard.current ? "step" : undefined}
              title={step.title}
              onClick={() => wizard.open(step.id)}
            >
              <span aria-hidden="true">{index + 1}</span>
              <span className="wizard-title">{step.title}</span>
            </button>
          </li>
        ))}
      </ol>
      <button
        type="button"
        className="icon-btn"
        aria-label={text.nextStep}
        title={text.nextStep}
        disabled={wizard.isLast}
        onClick={() => wizard.next()}
      >
        <Icon name="next" />
      </button>
    </nav>
  );
}

/** One step's inputs; hidden, not removed, while another step is open. */
export function WizardPanel<Id extends string>({
  wizard,
  id,
  children,
}: {
  wizard: Wizard<Id>;
  id: Id;
  children: ReactNode;
}) {
  return (
    <div
      className="wizard-panel"
      role="group"
      aria-label={wizard.steps.find((step) => step.id === id)?.title}
      data-step={id}
      tabIndex={-1}
      hidden={wizard.current !== id}
    >
      {children}
    </div>
  );
}
