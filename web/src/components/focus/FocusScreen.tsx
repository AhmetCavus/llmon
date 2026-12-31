import {
  freeFocusStart,
  localNow,
  PLAN_LIMITS,
  type Card,
  type CardSave,
  type Session,
  type Skill,
  type SkillColor,
} from "@llmon/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { useCards } from "../../lib/cards";
import { useLearning } from "../../lib/learning";
import { useMaterials } from "../../lib/materials";
import { useNotice } from "../../lib/notice";
import { dayShort, durationText } from "../../lib/plan";
import { useDarkStage, usePreferences } from "../../lib/preferences";
import { HOME, leaveFocus, navigate } from "../../lib/router";
import { useQuestions } from "../../lib/questions";
import { useQuestionSuggestions } from "../../lib/questionSuggestions";
import { useFocusSound } from "../../lib/sound/useFocusSound";
import { CardLearning } from "../cards/CardLearning";
import { confirmAction, Dialog } from "../Dialog";
import { GoalTag } from "../learn/GoalTag";
import {
  checkMaterial,
  draftOf,
  sameDraft,
  type MaterialDraft,
  type MaterialProblems,
} from "../materials/MaterialFields";
import type { Deck } from "../practice/Practice";
import { Quiz } from "../questions/Quiz";
import { FocusBackdrop } from "./FocusBackdrop";
import { FocusCards, useCardEntry } from "./FocusCards";
import { FocusFinish, type FinishChoice } from "./FocusFinish";
import type { SettlePages } from "./FocusNotePages";
import { FocusNotes } from "./FocusNotes";
import { FocusQuestions, useQuestionEntry } from "./FocusQuestions";
import { FocusTimer } from "./FocusTimer";
import {
  forgetFreeFocus,
  freeFocus,
  freeFocusId,
  isPaused,
  minutesSpent,
  paused,
  sessionFocus,
  useFocusState,
  useTimerEnd,
  withTimer,
  type FocusTimerState,
  type FreeFocusRun,
} from "./focusState";
import { SoundControls } from "./SoundControls";
import { StageControls } from "./StageControls";
import { soundOf } from "./themes";
import { useStage } from "./useStage";

const EDUCATION = "/education";
/** A timer that ended longer ago, such as before a reload, ends without its chime. */
const CHIME_LATE_MS = 60_000;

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
  const { skills } = useLearning();
  const skill = skills.find((entry) => entry.id === session?.skillId) ?? null;
  return loaded && session && isOpen ? <FocusLayer session={session} skill={skill} /> : null;
}

/**
 * A free focus on a learning goal, without a session, as a layer over the Dashboard at
 * `/focus/<skillId>`. Finishing it records the time as a completed session.
 */
export function FreeFocusScreen({ skillId }: { skillId: string }) {
  const { copy } = usePreferences();
  const { notify } = useNotice();
  const { loaded, skills } = useLearning();
  const skill = skills.find((entry) => entry.id === skillId && entry.status === "learning") ?? null;
  useEffect(() => {
    if (loaded && !skill) {
      notify(copy.focus.free.unavailable);
      navigate(HOME, { replace: true });
    }
  }, [copy, loaded, notify, skill]);
  return loaded && skill ? <FocusLayer session={null} skill={skill} /> : null;
}

type FocusLayerProps = { session: Session; skill: Skill | null } | { session: null; skill: Skill };

function FocusLayer({ session, skill }: FocusLayerProps) {
  useDarkStage();
  const { copy, locale } = usePreferences();
  const { notify } = useNotice();
  const { session: auth, today, refresh, failure } = useLearning();
  const { materials, tags, reload } = useMaterials();
  const focusId = session ? session.id : freeFocusId(skill.id);
  const [state, setState] = useFocusState(focusId, () =>
    session ? sessionFocus(session.id, session.minutes) : freeFocus(skill.id),
  );
  const { free } = state;
  const minutes = session?.minutes ?? free?.minutes ?? 0;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<MaterialDraft | null>(null);
  const [problems, setProblems] = useState<MaterialProblems>({});
  const [busy, setBusy] = useState(false);
  const [finishing, setFinishing] = useState(false);
  /** Learning cards or the quiz, in place of the notes. */
  const [practice, setPractice] = useState<"learn" | "quiz" | null>(null);
  /** The panels are hidden, so that only the background and the timer show. */
  const [isViewing, setViewing] = useState(false);
  /** The colour of the card on screen while practising, which the aurora takes on. */
  const [cardColor, setCardColor] = useState<SkillColor | null>(null);
  const [finishError, setFinishError] = useState<string | null>(null);
  const settlePages: SettlePages = useRef<SettlePages["current"]>(null);
  const closing = useRef(false);
  const text = copy.focus;
  const stageColor = cardColor ?? skill?.color;
  const { cards, add: addCards, answer: answerCard, reload: reloadCards } = useCards();
  /** Remembers what was made in a free focus, which has no session to link it to yet. */
  function remember(made: (run: FreeFocusRun) => Partial<FreeFocusRun>) {
    setState((current) =>
      current.free ? { ...current, free: { ...current.free, ...made(current.free) } } : current,
    );
  }
  async function storeCards(added: CardSave[], sessionId: string | null = null) {
    const created = await addCards(added, sessionId);
    const ids = created.map((card) => card.id);
    remember((run) => ({ cardIds: [...run.cardIds, ...ids] }));
    return created;
  }
  const entry = useCardEntry(storeCards, {
    sessionId: session?.id ?? null,
    skillId: skill?.id ?? null,
  });
  const isMadeHere = (record: { id: string; sessionId: string | null }, ids?: string[]) =>
    session ? record.sessionId === session.id : Boolean(ids?.includes(record.id));
  const sessionCards = cards.filter((card) => isMadeHere(card, free?.cardIds));
  const decks: Deck<Card>[] = [
    { id: "session", name: copy.cards.learn.sessionDeck, items: sessionCards },
    ...(skill
      ? [
          {
            id: "skill",
            name: skill.name,
            items: cards.filter((card) => card.skillId === skill.id),
          },
        ]
      : []),
  ];
  const {
    questions,
    add: addQuestion,
    answer: answerQuestion,
    reload: reloadQuestions,
  } = useQuestions();
  const questionEntry = useQuestionEntry(addQuestion, skill?.id ?? null);
  const suggestions = useQuestionSuggestions({
    skill: skill ? { ...skill, skillId: skill.id } : null,
    unsaved: [questionEntry.row.text],
    onAccept: (draft) => addQuestion({ ...draft, skillId: skill?.id ?? null }),
  });
  const skillQuestions = questions.filter((question) => question.skillId === skill?.id);
  const notes = materials.filter((material) => isMadeHere(material, free?.noteIds));
  const stored = notes.find((note) => note.id === selectedId) ?? null;
  const dirty = Boolean(draft && stored && !sameDraft(draft, draftOf(stored)));
  const sound = useFocusSound();
  const stage = useStage();
  const { signal } = stage;
  const setTimer = useCallback(
    (timer: FocusTimerState) => setState((current) => withTimer(current, timer)),
    [setState],
  );
  /** The learner started, resumed, paused or reset the timer: sound and background follow. */
  function changeTimer(timer: FocusTimerState) {
    setTimer(timer);
    if (timer.endsAt === null) {
      sound.stop();
    } else {
      sound.begin();
      signal("surge");
    }
  }
  // A free focus was started before it opened; its sound and background follow here.
  const isStarted = useRef(!session && state.timer.endsAt !== null);
  const { begin } = sound;
  const greet = useRef(begin);
  greet.current = begin;
  useEffect(() => {
    if (isStarted.current) {
      greet.current();
      signal("surge");
    }
  }, [signal]);
  useTimerEnd(state.timer, (late) => {
    // Stopped at zero, so a reload shows it as finished.
    setTimer({ remaining: 0, endsAt: null });
    if (late < CHIME_LATE_MS) {
      sound.end();
      signal("surge");
    }
  });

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
        ...(session ? { sessionId: session.id } : { skillIds: [skill.id] }),
      });
      remember((run) => ({ noteIds: [...run.noteIds, created.id] }));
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

  /** Stores the open note, a typed card and a typed question before Focus is left. */
  async function settleAll(): Promise<boolean> {
    const isNoteKept = await settle();
    const isCardKept = await entry.settle();
    const isQuestionKept = await questionEntry.settle();
    return isNoteKept && isCardKept && isQuestionKept;
  }

  // Closing saves the open note with its pages and what was typed; only what cannot be saved asks
  // first. While practising or looking at the background it only ends that.
  async function close() {
    if (isViewing) {
      setViewing(false);
      return;
    }
    if (practice) {
      setPractice(null);
      return;
    }
    if (closing.current) {
      return;
    }
    closing.current = true;
    const isKept = await settleAll();
    if (isKept || confirmAction(text.notes.unsaved)) {
      if (free) {
        // Time spent elsewhere must not count.
        setTimer(paused(state.timer));
      }
      leaveFocus(session ? EDUCATION : HOME);
    }
    closing.current = false;
  }

  // Practising takes the place of the notes, so the open one is stored first.
  async function open(next: "learn" | "quiz") {
    if (await settle()) {
      setPractice(next);
    }
  }

  async function openFinish() {
    if (await settleAll()) {
      if (free) {
        // The time shown in the finish step is the time that is recorded.
        changeTimer(paused(state.timer));
      }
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
      if (!session) {
        if (choice.complete) {
          const local = localNow();
          await auth.api.recordFocus({
            today: local.today,
            skillId: skill.id,
            title: choice.title.trim() || text.free.title,
            start: freeFocusStart(local.now, spent),
            minutes: spent,
            materialIds: notes.map((note) => note.id).slice(-PLAN_LIMITS.focusRecords),
            cardIds: sessionCards.map((card) => card.id).slice(-PLAN_LIMITS.focusRecords),
          });
        }
        forgetFreeFocus(skill.id);
      } else if (choice.complete) {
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
      leaveFocus(session ? EDUCATION : HOME);
      await refresh("sessions");
    } catch (error) {
      setFinishError(failure(error));
      setBusy(false);
    }
  }

  const spent = free
    ? Math.min(minutesSpent({ timer: state.timer, free }), PLAN_LIMITS.maxMinutes)
    : 0;
  const steps = session?.steps ?? [];
  const ticked = state.ticked.filter((index) => index < steps.length);
  function toggleStep(index: number) {
    if (!ticked.includes(index)) {
      signal("meteor");
    }
    setState((current) => ({
      ...current,
      ticked: current.ticked.includes(index)
        ? current.ticked.filter((entry) => entry !== index)
        : [...current.ticked, index],
    }));
  }

  const outcome = session ? session.outcome : skill.outcome;
  const hasPanels = practice === null && !finishing;
  const timer = <FocusTimer minutes={minutes} value={state.timer} onChange={changeTimer} />;
  const practiceProps = {
    onColor: setCardColor,
    onExit: () => setPractice(null),
  };
  /** Stores an answer and lets a meteor fall for a known one. */
  const celebrated =
    (answer: (id: string, knew: boolean) => Promise<void>) => (id: string, knew: boolean) => {
      if (knew) {
        signal("meteor");
      }
      return answer(id, knew);
    };

  return (
    <Dialog
      title={text.title(session?.title ?? skill?.name ?? "")}
      full
      onClose={() => void close()}
      actions={
        <>
          <SoundControls sound={sound} />
          <StageControls
            stage={stage}
            onTheme={(theme) => sound.choose(soundOf(theme))}
            view={
              hasPanels
                ? { isOpen: isViewing, toggle: () => setViewing((current) => !current) }
                : null
            }
          />
        </>
      }
    >
      <FocusBackdrop
        stage={stage}
        color={stageColor ?? null}
        paused={isPaused(state.timer, minutes)}
      />
      {practice === "learn" ? (
        <CardLearning decks={decks} onAnswer={celebrated(answerCard)} {...practiceProps} />
      ) : practice === "quiz" ? (
        <Quiz
          decks={[{ id: "skill", name: skill?.name ?? "", items: skillQuestions }]}
          onAnswer={celebrated(answerQuestion)}
          {...practiceProps}
        />
      ) : finishing ? (
        <FocusFinish
          notes={notes}
          skillId={skill ? skill.id : null}
          spent={session ? null : spent}
          busy={busy}
          error={finishError}
          onBack={() => setFinishing(false)}
          onConfirm={(choice) => void finish(choice)}
        />
      ) : (
        <>
          {isViewing && <div className="focus-view">{timer}</div>}
          {/* Hidden, not removed: what is typed and not stored yet stays. */}
          <div className="focus-grid" hidden={isViewing}>
            <section
              className="focus-session"
              aria-label={session ? text.sessionLabel : text.free.title}
            >
              <p className="focus-when">
                {skill && <GoalTag name={skill.name} color={skill.color} />}
                <span className="meta">
                  {session
                    ? `${dayShort(locale, session.date)} · ${session.start}`
                    : text.free.title}{" "}
                  · {durationText(copy, minutes)}
                </span>
              </p>
              {outcome && <p className="focus-outcome">{outcome}</p>}
              {session && (
                <div className="part">
                  <h3>{text.steps}</h3>
                  {steps.length > 0 && (
                    <span className="meta">{text.stepsDone(ticked.length, steps.length)}</span>
                  )}
                </div>
              )}
              {!session ? null : steps.length === 0 ? (
                <p className="meta">{text.noSteps}</p>
              ) : (
                <ul className="focus-steps">
                  {steps.map((step, index) => (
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
              {session && (session.deliverable || session.doneWhen) && (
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
              {!isViewing && timer}
            </section>
            <div className="focus-side">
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
              <FocusCards
                cards={sessionCards}
                entry={entry}
                canLearn={!busy && decks.some((deck) => deck.items.length > 0)}
                onLearn={() => void open("learn")}
                onChanged={reloadCards}
              />
              <FocusQuestions
                questions={skillQuestions}
                entry={questionEntry}
                skill={skill?.name ?? ""}
                suggestions={suggestions}
                canQuiz={!busy && skillQuestions.length > 0}
                onQuiz={() => void open("quiz")}
                onChanged={reloadQuestions}
              />
            </div>
          </div>
          <footer className="actionsrow focus-footer" hidden={isViewing}>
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
