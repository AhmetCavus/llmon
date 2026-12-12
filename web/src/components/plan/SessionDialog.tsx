import { useState, type FormEvent } from "react";
import {
  filterSkills,
  PLAN_LIMITS,
  SESSION_PRIORITIES,
  type Session,
  type SessionPriority,
} from "@llmon/shared";
import { useLearning } from "../../lib/learning";
import { useNotice } from "../../lib/notice";
import { dayLabel } from "../../lib/plan";
import { usePreferences } from "../../lib/preferences";
import { confirmAction, Dialog } from "../Dialog";
import { Icon } from "../Icon";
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
 * the current week can also be reworded ("Edit details"), planned or added by hand.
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

  async function save(event: FormEvent) {
    event.preventDefault();
    // Evidence is checked before anything is saved, so a wrong link changes nothing.
    const evidenceChanged = Boolean(session && form.done && !sameEvidence(evidence, savedEvidence));
    const checked = evidenceChanged ? checkEvidence(copy, evidence) : null;
    if (checked && "problems" in checked) {
      setProblems(checked.problems);
      return;
    }
    setProblems({});
    // The wording is checked too, and sent only when the learner changed it.
    const checkedWording = wording ? checkWording(copy, wording, Number(form.minutes)) : null;
    if (checkedWording && "problems" in checkedWording) {
      setWordingProblems(checkedWording.problems);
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
    <Dialog title={session ? text.title : text.addTitle} onClose={onClose}>
      <form className="form" onSubmit={save}>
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
        {session && !isNextWeek && (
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
        {error && (
          <p className="alert error" role="alert">
            {error}
          </p>
        )}
        <footer className="actionsrow">
          <button className="btn primary" type="submit" disabled={busy || !form.skillId}>
            {text.save}
          </button>
          <button className="btn" type="button" onClick={onClose} disabled={busy}>
            {copy.common.cancel}
          </button>
          {session && (
            <button
              className="btn destructive push-end"
              type="button"
              onClick={remove}
              disabled={busy}
            >
              {text.delete}
            </button>
          )}
        </footer>
      </form>
    </Dialog>
  );
}
