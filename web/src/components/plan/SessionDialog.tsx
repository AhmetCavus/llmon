import { useState } from "react";
import {
  filterSkills,
  isFreeFocus,
  PLAN_LIMITS,
  SESSION_PRIORITIES,
  type Session,
  type SessionPriority,
} from "@llmon/shared";
import { useLearning } from "../../lib/learning";
import { useNotice } from "../../lib/notice";
import { dayLabel, durationText } from "../../lib/plan";
import { usePreferences } from "../../lib/preferences";
import { confirmAction, Dialog, DialogAction } from "../Dialog";
import { Icon } from "../Icon";
import { useWizard, WizardNav, WizardPanel } from "../Wizard";
import {
  checkEvidence,
  EvidenceFields,
  evidenceOf,
  sameEvidence,
  type EvidenceProblems,
} from "./EvidenceForm";
import { SessionDetail } from "./SessionDetail";
import {
  checkWording,
  sameWording,
  SessionWordingFields,
  type WordingProblems,
  type WordingValue,
} from "./SessionWordingFields";

/**
 * One learning session, as the kit's session modal: day within this week, start time,
 * duration, priority and "Session complete". Without a session it adds one by hand for a
 * learning goal. A conflicting time is refused with the other session's name. A planned
 * session also shows its steps, result, done-when check and the kept resources it uses. A
 * completed session shows its evidence (note and link), the same as in Progress. A session of
 * the current week can also be reworded ("Edit details"), planned or added by hand. What the
 * session is and its completion are one step, its time and priority the other.
 */
export function SessionDialog({
  session,
  skillId,
  onClose,
}: {
  session: Session | null;
  /** The goal preselected when adding a session. */
  skillId?: string;
  onClose: () => void;
}) {
  const { copy, locale } = usePreferences();
  const { notify } = useNotice();
  const {
    session: auth,
    skills,
    resources,
    week,
    nextWeek,
    today,
    refresh,
    failure,
  } = useLearning();
  const text = copy.plan.session;
  const goals = filterSkills(skills, "learning", locale);
  const [form, setForm] = useState({
    skillId: session?.skillId ?? skillId ?? goals[0]?.id ?? "",
    title: session?.title ?? "",
    outcome: session?.outcome ?? "",
    date: session?.date ?? (week.includes(today) ? today : week[0]!),
    start: session?.start ?? "18:00",
    minutes: session?.minutes ?? 45,
    priority: (session?.priority ?? "normal") as SessionPriority,
    done: session?.done ?? false,
  });
  const savedEvidence = session ? evidenceOf(session) : { note: "", link: "" };
  const [evidence, setEvidence] = useState(savedEvidence);
  const [problems, setProblems] = useState<EvidenceProblems>({});
  const savedWording: WordingValue | null = session
    ? {
        title: session.title,
        outcome: session.outcome,
        steps: session.steps,
        deliverable: session.deliverable,
        doneWhen: session.doneWhen,
      }
    : null;
  const [wording, setWording] = useState<WordingValue | null>(null);
  const [wordingProblems, setWordingProblems] = useState<WordingProblems>({});
  const isEditableWeek = (date: string) => week.includes(date) || nextWeek.includes(date);
  const canReword = Boolean(session && isEditableWeek(session.date));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((current) => ({ ...current, [key]: value }));
  const goal = skills.find((skill) => skill.id === form.skillId);
  // An open session can move to next week and back; there it cannot be completed yet.
  const canPostpone = Boolean(session && !form.done);
  const isNextWeek = nextWeek.includes(form.date);
  const offered = canPostpone ? [...week, ...nextWeek] : week;
  const days = offered.includes(form.date) ? offered : [form.date, ...offered];

  const wizard = useWizard({
    steps: [
      { id: "session", title: text.stepNames.session },
      { id: "time", title: text.stepNames.time },
    ],
    isNew: !session,
  });

  async function save() {
    // Evidence is checked before anything is saved, so a wrong link changes nothing.
    const evidenceChanged = Boolean(session && form.done && !sameEvidence(evidence, savedEvidence));
    const checked = evidenceChanged ? checkEvidence(copy, evidence) : null;
    if (checked && "problems" in checked) {
      setProblems(checked.problems);
      wizard.open("session");
      return;
    }
    setProblems({});
    // The wording is checked too, and sent only when the learner changed it.
    const checkedWording = wording ? checkWording(copy, wording, Number(form.minutes)) : null;
    if (checkedWording && "problems" in checkedWording) {
      setWordingProblems(checkedWording.problems);
      wizard.open("session");
      return;
    }
    setWordingProblems({});
    const changedWording =
      checkedWording && savedWording && !sameWording(checkedWording.wording, savedWording)
        ? { wording: checkedWording.wording }
        : {};
    setBusy(true);
    setError("");
    const time = {
      today,
      date: form.date,
      start: form.start,
      minutes: Number(form.minutes),
      priority: form.priority,
    };
    try {
      if (session) {
        await auth.api.updateSession(session.id, { ...time, done: form.done, ...changedWording });
        if (checked && "evidence" in checked) {
          await auth.api.sessionEvidence(session.id, checked.evidence);
        }
      } else {
        await auth.api.createSession({
          ...time,
          skillId: form.skillId,
          title: form.title,
          outcome: form.outcome,
        });
      }
      await refresh("sessions");
      notify(session ? text.saved : text.created);
      onClose();
    } catch (failed) {
      setError(failure(failed));
      setBusy(false);
    }
  }

  async function remove() {
    if (!session) {
      return;
    }
    // The session's materials stay in Materials; the confirmation says so when it has any.
    let kept = 0;
    try {
      kept = (await auth.api.sessionMaterials(session.id)).length;
    } catch {
      kept = 0;
    }
    const message =
      kept > 0 ? text.deleteWithMaterials(session.title, kept) : text.deleteConfirm(session.title);
    if (!confirmAction(message)) {
      return;
    }
    setBusy(true);
    try {
      await auth.api.deleteSession(session.id);
      await refresh("sessions");
      notify(text.deleted);
      onClose();
    } catch (failed) {
      setError(failure(failed));
      setBusy(false);
    }
  }

  return (
    <Dialog
      title={session ? text.title : text.addTitle}
      onClose={onClose}
      actions={
        <>
          {session && (
            <DialogAction
              icon="trash"
              label={text.delete}
              tone="destructive"
              onClick={() => void remove()}
              disabled={busy}
            />
          )}
          <DialogAction
            icon="save"
            label={text.save}
            tone="primary"
            form={wizard.formId}
            disabled={busy || !form.skillId}
          />
        </>
      }
      steps={<WizardNav wizard={wizard} />}
      error={error}
    >
      <form className="form" {...wizard.formProps(() => void save())}>
        <WizardPanel wizard={wizard} id="session">
          {session && (
            <p className="meta">
              {dayLabel(locale, form.date)} · {form.start} · {durationText(copy, form.minutes)}
            </p>
          )}
          {session && wording ? (
            <div>
              <span className="tiny">{goal?.name}</span>
              <SessionWordingFields
                id={`session-wording-${session.id}`}
                value={wording}
                minutes={Number(form.minutes)}
                problems={wordingProblems}
                onChange={(value) => {
                  setWording(value);
                  setWordingProblems({});
                }}
              />
            </div>
          ) : session ? (
            <div>
              <span className="tiny">{goal?.name}</span>
              <h3>{session.title}</h3>
              {session.outcome && <p className="hint">{session.outcome}</p>}
              <SessionDetail
                steps={session.steps}
                deliverable={session.deliverable}
                doneWhen={session.doneWhen}
                resources={resources.filter((entry) => session.resourceIds.includes(entry.id))}
              />
              {canReword && savedWording && (
                <button
                  type="button"
                  className="btn edu-small"
                  onClick={() => setWording(savedWording)}
                >
                  <Icon name="edit" size={16} />
                  {session.steps.length > 0 ? text.editDetails : text.addSteps}
                </button>
              )}
            </div>
          ) : (
            <>
              <label>
                {text.goal}
                <select
                  required
                  value={form.skillId}
                  onChange={(event) => set("skillId", event.target.value)}
                >
                  {goals.map((skill) => (
                    <option key={skill.id} value={skill.id}>
                      {skill.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {text.name}
                <input
                  required
                  maxLength={PLAN_LIMITS.title}
                  value={form.title}
                  onChange={(event) => set("title", event.target.value)}
                />
              </label>
              <label>
                {text.outcome}
                <input
                  maxLength={PLAN_LIMITS.outcome}
                  value={form.outcome}
                  onChange={(event) => set("outcome", event.target.value)}
                />
              </label>
            </>
          )}
          {session && !isNextWeek && !isFreeFocus(session) && (
            <label className="checkrow">
              <input
                type="checkbox"
                checked={form.done}
                onChange={(event) => set("done", event.target.checked)}
              />
              {text.complete}
            </label>
          )}
          {session && form.done && (
            <EvidenceFields
              id={`session-evidence-${session.id}`}
              value={evidence}
              problems={problems}
              onChange={setEvidence}
            />
          )}
        </WizardPanel>
        <WizardPanel wizard={wizard} id="time">
          <div className="dual">
            <label>
              {text.day}
              <select value={form.date} onChange={(event) => set("date", event.target.value)}>
                {days.map((date) => (
                  <option key={date} value={date}>
                    {dayLabel(locale, date)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {text.start}
              <input
                type="time"
                required
                value={form.start}
                onChange={(event) => set("start", event.target.value)}
              />
            </label>
          </div>
          <label>
            {text.minutes}
            <input
              type="number"
              required
              min={PLAN_LIMITS.minMinutes}
              max={PLAN_LIMITS.maxMinutes}
              step={5}
              value={form.minutes}
              onChange={(event) => set("minutes", Number(event.target.value))}
            />
          </label>
          <label>
            {text.priority}
            <select
              value={form.priority}
              onChange={(event) => set("priority", event.target.value as SessionPriority)}
            >
              {SESSION_PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {copy.plan.priorities[priority]}
                </option>
              ))}
            </select>
          </label>
        </WizardPanel>
      </form>
    </Dialog>
  );
}
