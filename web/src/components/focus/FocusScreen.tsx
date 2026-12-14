import type { Session } from "@llmon/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLearning } from "../../lib/learning";
import { useMaterials } from "../../lib/materials";
import { useNotice } from "../../lib/notice";
import { dayShort, durationText } from "../../lib/plan";
import { usePreferences } from "../../lib/preferences";
import { navigate } from "../../lib/router";
import { confirmAction, Dialog } from "../Dialog";
import { goalClass, GoalTag } from "../learn/GoalTag";
import {
  checkMaterial,
  draftOf,
  sameDraft,
  type MaterialDraft,
  type MaterialProblems,
} from "../materials/MaterialFields";
import { FocusFinish, type FinishChoice } from "./FocusFinish";
import type { SettlePages } from "./FocusNotePages";
import { FocusNotes } from "./FocusNotes";
import { FocusTimer } from "./FocusTimer";
import { useFocusState, type FocusTimerState } from "./focusState";

const EDUCATION = "/education";

/**
 * Soft fields of light that drift behind Focus, in the session goal's colour and the secondary
 * and tertiary roles, as in ellma's focus mode. Purely decorative.
 */
function FocusAmbience({ className }: { className: string }) {
  return (
    <div className={`focus-ambient ${className}`} aria-hidden="true">
      <i className="focus-wash" />
      {Array.from({ length: 6 }, (_, field) => (
        <span key={field} />
      ))}
    </div>
  );
}

/**
 * Focus: one open session of this week as a full-screen layer over the Education Plan, at
 * `/education/focus/<id>`. A session that is not open, not in this week or not the
 * learner's goes back to the Education Plan with a notice.
 */
export function FocusScreen({ sessionId }: { sessionId: string }) {
  const { copy } = usePreferences();
  const { notify } = useNotice();
  const { loaded, sessions } = useLearning();
  const session = sessions.find((entry) => entry.id === sessionId) ?? null;
  const isOpen = session !== null && !session.done;
  useEffect(() => {
    if (loaded && !isOpen) {
      notify(copy.focus.unavailable);
      navigate(EDUCATION, { replace: true });
    }
  }, [copy, isOpen, loaded, notify]);
  return loaded && session && isOpen ? <FocusLayer session={session} /> : null;
}

function FocusLayer({ session }: { session: Session }) {
  const { copy, locale } = usePreferences();
  const { notify } = useNotice();
  const { session: auth, skills, today, refresh, failure } = useLearning();
  const { materials, tags, reload } = useMaterials();
  const [state, setState] = useFocusState(session.id, session.minutes);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<MaterialDraft | null>(null);
  const [problems, setProblems] = useState<MaterialProblems>({});
  const [busy, setBusy] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [finishError, setFinishError] = useState<string | null>(null);
  const settlePages: SettlePages = useRef<SettlePages["current"]>(null);
  const closing = useRef(false);
  const text = copy.focus;
  const skill = skills.find((entry) => entry.id === session.skillId);
  const notes = materials.filter((material) => material.sessionId === session.id);
  const stored = notes.find((note) => note.id === selectedId) ?? null;
  const dirty = Boolean(draft && stored && !sameDraft(draft, draftOf(stored)));
  const setTimer = useCallback(
    (timer: FocusTimerState) => setState((current) => ({ ...current, timer })),
    [setState],
  );

  function choose(note: (typeof notes)[number] | null) {
    setSelectedId(note?.id ?? null);
    setDraft(note ? draftOf(note) : null);
    setProblems({});
  }

  /** Saves the open note if it changed; false when it cannot be saved. */
  async function saveDraft(announce = false): Promise<boolean> {
    if (!draft || !stored || !dirty) {
      return true;
    }
    const found = checkMaterial(copy, draft);
    if (Object.keys(found).length > 0) {
      setProblems(found);
      return false;
    }
    setBusy(true);
    try {
      const saved = await auth.api.updateMaterial(stored.id, draft);
      await reload();
      setDraft(draftOf(saved));
      if (announce) {
        notify(text.notes.saved);
      }
      return true;
    } catch (error) {
      notify(failure(error));
      return false;
    } finally {
      setBusy(false);
    }
  }

  /** Stores the open note with its pages before it is left; false when something is not stored. */
  async function settle(): Promise<boolean> {
    const isTextKept = await saveDraft();
    const arePagesKept = (await settlePages.current?.()) ?? true;
    return isTextKept && arePagesKept;
  }

  async function select(id: string) {
    if (id === selectedId || !(await settle())) {
      return;
    }
    choose(notes.find((note) => note.id === id) ?? null);
  }

  async function add() {
    if (!(await settle())) {
      return;
    }
    setBusy(true);
    try {
      const time = new Date().toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
      const created = await auth.api.createMaterial({
        label: text.notes.defaultLabel(time),
        sessionId: session.id,
      });
      await reload();
      choose(created);
    } catch (error) {
      notify(failure(error));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!stored || !confirmAction(copy.materials.dialog.deleteConfirm(stored.label))) {
      return;
    }
    setBusy(true);
    try {
      await auth.api.deleteMaterial(stored.id);
      await reload();
      choose(null);
      notify(text.notes.deleted);
    } catch (error) {
      notify(failure(error));
    } finally {
      setBusy(false);
    }
  }

  // Closing saves the open note and waits for its pages; only what cannot be saved asks first.
  async function close() {
    if (closing.current) {
      return;
    }
    closing.current = true;
    const isKept = await settle();
    if (isKept || confirmAction(text.notes.unsaved)) {
      navigate(EDUCATION);
    }
    closing.current = false;
  }

  async function openFinish() {
    if (await settle()) {
      setFinishError(null);
      setFinishing(true);
    }
  }

  async function finish(choice: FinishChoice) {
    setBusy(true);
    setFinishError(null);
    try {
      const assignsLinks =
        choice.ids.length > 0 && (choice.skillIds.length > 0 || choice.roleIds.length > 0);
      if (assignsLinks) {
        await auth.api.assignMaterials(choice);
      }
      if (choice.complete) {
        const { date, start, minutes, priority } = session;
        await auth.api.updateSession(session.id, {
          today,
          date,
          start,
          minutes,
          priority,
          done: true,
        });
      }
      notify(text.finish.done);
      navigate(EDUCATION);
      await refresh("sessions");
    } catch (error) {
      setFinishError(failure(error));
      setBusy(false);
    }
  }

  const ticked = state.ticked.filter((index) => index < session.steps.length);
  const toggleStep = (index: number) =>
    setState((current) => ({
      ...current,
      ticked: current.ticked.includes(index)
        ? current.ticked.filter((entry) => entry !== index)
        : [...current.ticked, index],
    }));

  return (
    <Dialog title={text.title(session.title)} full onClose={() => void close()}>
      <FocusAmbience className={goalClass(skill?.color)} />
      {finishing ? (
        <FocusFinish
          notes={notes}
          skillId={skill ? skill.id : null}
          busy={busy}
          error={finishError}
          onBack={() => setFinishing(false)}
          onConfirm={(choice) => void finish(choice)}
        />
      ) : (
        <>
          <div className="focus-grid">
            <section className="focus-session" aria-label={text.sessionLabel}>
              <p className="focus-when">
                {skill && <GoalTag name={skill.name} color={skill.color} />}
                <span className="meta">
                  {dayShort(locale, session.date)} · {session.start} ·{" "}
                  {durationText(copy, session.minutes)}
                </span>
              </p>
              {session.outcome && <p className="focus-outcome">{session.outcome}</p>}
              <div className="part">
                <h3>{text.steps}</h3>
                {session.steps.length > 0 && (
                  <span className="meta">
                    {text.stepsDone(ticked.length, session.steps.length)}
                  </span>
                )}
              </div>
              {session.steps.length === 0 ? (
                <p className="meta">{text.noSteps}</p>
              ) : (
                <ul className="focus-steps">
                  {session.steps.map((step, index) => (
                    <li key={index} className={ticked.includes(index) ? "is-ticked" : undefined}>
                      <label>
                        <input
                          type="checkbox"
                          checked={ticked.includes(index)}
                          onChange={() => toggleStep(index)}
                        />
                        <span>{step.text}</span>
                        <small>{durationText(copy, step.minutes)}</small>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
              {(session.deliverable || session.doneWhen) && (
                <dl className="session-result">
                  {session.deliverable && (
                    <div>
                      <dt>{copy.plan.session.deliverable}</dt>
                      <dd>{session.deliverable}</dd>
                    </div>
                  )}
                  {session.doneWhen && (
                    <div>
                      <dt>{copy.plan.session.doneWhen}</dt>
                      <dd>{session.doneWhen}</dd>
                    </div>
                  )}
                </dl>
              )}
              <FocusTimer minutes={session.minutes} value={state.timer} onChange={setTimer} />
            </section>
            <FocusNotes
              notes={notes}
              selectedId={selectedId}
              draft={draft}
              problems={problems}
              knownTags={tags}
              busy={busy}
              dirty={dirty}
              onAdd={() => void add()}
              onSelect={(id) => void select(id)}
              onChange={(next, changed) => {
                setDraft(next);
                setProblems((current) => ({ ...current, [changed]: undefined }));
              }}
              onSave={() => void saveDraft(true)}
              onDelete={() => void remove()}
              onPagesSaved={reload}
              settlePages={settlePages}
            />
          </div>
          <footer className="actionsrow focus-footer">
            <button
              type="button"
              className="btn primary"
              onClick={() => void openFinish()}
              disabled={busy}
            >
              {text.finish.open}
            </button>
          </footer>
        </>
      )}
    </Dialog>
  );
}
