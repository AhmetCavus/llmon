import { useState } from "react";
import {
  cleanAliases,
  cleanCertifications,
  SKILL_LEVELS,
  SKILL_LIMITS,
  SKILL_STATUSES,
  SKILL_STRATEGY_KINDS,
  toApiError,
  type SkillColor,
  type SkillStrategyKind,
  type Skill,
  type SkillDetails,
  type SkillInput,
} from "@llmon/shared";
import { useSelectedConcept } from "../../lib/conceptMotion";
import { useFocusStart } from "../../lib/focusStart";
import { useKnowledgeLinks } from "../../lib/knowledgeLinks";
import { useLearning } from "../../lib/learning";
import { useSkillQuestions } from "../../lib/skillQuestions";
import { useSkillDocs } from "../../lib/skillDocs";
import { useNotice } from "../../lib/notice";
import { usePreferences } from "../../lib/preferences";
import { confirmAction, Dialog, DialogAction } from "../Dialog";
import { KnowledgeField } from "../knowledge/KnowledgeField";
import { KnowledgeSuggestions } from "../knowledge/KnowledgeSuggestions";
import { MoveSkillDialog } from "../knowledge/MoveSkillDialog";
import { useWizard, WizardNav, WizardPanel } from "../Wizard";
import { ColorPicker } from "./ColorPicker";
import { CertificationsField } from "./CertificationsField";
import { SkillIcon } from "./ConceptIcon";
import {
  MilestonesField,
  milestoneRows,
  withNewMilestones,
  type MilestoneRow,
} from "./MilestonesField";
import { experienceTitle, names, period } from "./parts";
import { SkillDetailsPanel, type DetailPart } from "./SkillDetailsPanel";
import { SkillDocsField } from "./SkillDocsField";
import { SkillQuestionsField } from "./SkillQuestionsField";
import { QuizScreen } from "../practice/PracticeScreen";

/**
 * Add, edit or review a skill, as the design kit's skill modal. A skill that needs review
 * opens with a notice asking the learner to confirm their level or defer it. The optional
 * strategic goal is what the goal's weekly plans work toward; milestones are the steps toward
 * the target. Documentation is stored after the skill, entry by entry: when one fails, the
 * dialog stays open on the stored skill; its knowledge and questions follow in the same way. "Suggest details"
 * fills parts of the form only when the learner accepts them. The inputs are divided into five
 * steps (`useWizard`).
 */
export function SkillDialog({
  skill: opened,
  onClose,
  onOpen,
}: {
  skill: Skill | null;
  onClose: () => void;
  /** Opens another skill, for example the existing one after a duplicate name. */
  onOpen: (id: string) => void;
}) {
  const { copy } = usePreferences();
  const { notify } = useNotice();
  const { session, experience, today, refresh, failure } = useLearning();
  const text = copy.skillProfile.dialog;
  /** Set once a new skill is stored while the dialog stays open, so saving again updates it. */
  const [created, setCreated] = useState<Skill | null>(null);
  const skill = opened ?? created;
  const docs = useSkillDocs(opened?.id ?? null);
  const links = useKnowledgeLinks("skill", opened?.id ?? null);
  const questions = useSkillQuestions(opened?.id ?? null);
  const startFocus = useFocusStart();
  const [quizzing, setQuizzing] = useState(false);
  useSelectedConcept(opened?.id ?? null);
  const [moving, setMoving] = useState(false);
  const review = skill?.status === "needs_review";
  const [form, setForm] = useState({
    name: skill?.name ?? "",
    aliases: skill?.aliases.join(", ") ?? "",
    level: skill?.level ?? "new",
    target: skill?.target ?? "independent",
    status: skill?.status ?? "learning",
    outcome: skill?.outcome ?? "",
    evidenceNote: skill?.evidenceNote ?? "",
    experienceIds: skill?.experienceIds ?? [],
    /** Empty for a new skill: the server picks the least-used colour unless one is chosen. */
    color: (skill?.color ?? "") as SkillColor | "",
    strategyKind: (skill?.strategy?.kind ?? "") as SkillStrategyKind | "",
    certifications: skill?.strategy?.certifications ?? [],
    strategyDescription: skill?.strategy?.description ?? "",
    targetDate: skill?.strategy?.targetDate ?? "",
    milestones: milestoneRows(skill?.milestones ?? []),
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [duplicate, setDuplicate] = useState<{ id: string; name: string } | null>(null);
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const wizard = useWizard({
    steps: [
      { id: "basics", title: text.steps.basics },
      { id: "goal", title: text.steps.goal },
      { id: "knowledge", title: text.steps.knowledge },
      { id: "questions", title: text.steps.questions },
      { id: "evidence", title: text.steps.evidence },
    ],
    isNew: !skill,
  });

  /** Stores the skill with everything in the dialog and closes it; `then` runs once it is. */
  async function save(then?: (saved: Skill) => void) {
    setError("");
    setDuplicate(null);
    if (!docs.check()) {
      setError(copy.skillProfile.docs.checkEntries);
      wizard.open("knowledge");
      return;
    }
    if (!questions.check()) {
      setError(copy.questions.checkEntries);
      wizard.open("questions");
      return;
    }
    setBusy(true);
    const {
      strategyKind,
      certifications,
      strategyDescription,
      targetDate,
      color,
      milestones,
      ...fields
    } = form;
    const input: SkillInput = {
      ...fields,
      ...(color ? { color } : {}),
      today,
      milestones: milestones
        .filter((row) => row.text.trim())
        .map(({ id, text: milestone, done }) => ({ ...(id ? { id } : {}), text: milestone, done })),
      aliases: names(form.aliases),
      strategy: strategyKind
        ? {
            kind: strategyKind,
            certifications: strategyKind === "certification" ? certifications : [],
            description: strategyDescription,
            targetDate,
          }
        : null,
    };
    try {
      const saved = skill
        ? await session.api.updateSkill(skill.id, input)
        : await session.api.createSkill(input);
      if (!opened) {
        setCreated(saved);
      }
      const notStored = await docs.save(saved.id);
      const problems = notStored.length > 0 ? [copy.skillProfile.docs.notStored(notStored)] : [];
      try {
        await links.save(saved.id);
      } catch (failed) {
        problems.push(copy.knowledge.field.notStored(failure(failed)));
      }
      const unsaved = await questions.save(saved.id);
      if (unsaved > 0) {
        problems.push(copy.questions.notStored(unsaved));
      }
      await refresh("skills", "briefs", "knowledge");
      if (problems.length > 0) {
        // The stored milestones have ids now; saving again must keep them.
        set("milestones", milestoneRows(saved.milestones));
        setError(problems.join(" "));
        return;
      }
      notify(text.saved);
      onClose();
      then?.(saved);
    } catch (failed) {
      const apiError = toApiError(failed);
      if (apiError.code === "duplicate") {
        const id = String(apiError.details.existingId ?? "");
        const name = String(apiError.details.existingName ?? form.name);
        setDuplicate(id ? { id, name } : null);
        setError(text.duplicate(name));
      } else {
        setError(failure(failed));
      }
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!skill || !confirmAction(text.removeConfirm(skill.name))) {
      return;
    }
    setBusy(true);
    try {
      await session.api.deleteSkill(skill.id);
      await refresh("skills", "briefs", "sessions", "resources", "roles", "knowledge");
      notify(text.removed);
      onClose();
    } catch (failed) {
      setError(failure(failed));
      setBusy(false);
    }
  }

  const levels = SKILL_LEVELS.map((level) => (
    <option key={level} value={level}>
      {copy.skillProfile.levels[level]}
    </option>
  ));
  /** Applies one accepted part of the suggested details to the form. */
  function accept(part: DetailPart, details: SkillDetails) {
    if (part === "outcome") {
      set("outcome", details.outcome);
    } else if (part === "aliases") {
      set(
        "aliases",
        cleanAliases(form.name, [...names(form.aliases), ...details.aliases]).join(", "),
      );
    } else if (part === "milestones") {
      set("milestones", withNewMilestones(form.milestones, details.milestones));
    } else {
      setForm((current) => ({
        ...current,
        strategyKind: "certification",
        certifications: cleanCertifications([
          ...(current.strategyKind === "certification" ? current.certifications : []),
          { name: details.certification, url: "" },
        ]).slice(0, SKILL_LIMITS.certifications),
      }));
    }
  }
  const certifications =
    form.strategyKind === "certification" ? cleanCertifications(form.certifications) : [];
  const currentDetails: Record<DetailPart, string> = {
    outcome: form.outcome,
    aliases: form.aliases,
    milestones: form.milestones.map((row) => row.text).join(" · "),
    certification: certifications.map(({ name }) => name).join(" · "),
  };

  const toggle = (id: string) =>
    set(
      "experienceIds",
      form.experienceIds.includes(id)
        ? form.experienceIds.filter((entry) => entry !== id)
        : [...form.experienceIds, id],
    );

  return (
    <Dialog
      title={!skill ? text.addTitle : review ? text.reviewTitle : text.editTitle}
      icon={<SkillIcon color={form.color || skill?.color || "slate"} size={32} />}
      onClose={onClose}
      wide
      actions={
        <>
          {skill && (
            <>
              <DialogAction
                icon="trash"
                label={text.remove}
                tone="destructive"
                onClick={() => void remove()}
                disabled={busy}
              />
              <DialogAction
                icon="drop"
                label={copy.knowledge.move.action}
                onClick={() => setMoving(true)}
                disabled={busy}
              />
            </>
          )}
          {opened && form.status === "learning" && (
            // Focus takes the place of this page, so nothing typed here may be lost.
            <DialogAction
              icon="focus"
              label={copy.focus.starting.saveFirst}
              tone="secondary"
              onClick={() => wizard.submit(() => void save(({ id }) => startFocus(id)))}
              disabled={busy}
            />
          )}
          <DialogAction
            icon="save"
            label={text.save}
            tone="primary"
            form={wizard.formId}
            disabled={busy}
          />
        </>
      }
      steps={<WizardNav wizard={wizard} />}
      error={
        error && (
          <>
            {error}{" "}
            {duplicate && (
              <button type="button" className="linkbtn" onClick={() => onOpen(duplicate.id)}>
                {text.openExisting}
              </button>
            )}
          </>
        )
      }
    >
      <form className="form" {...wizard.formProps(() => void save())}>
        <WizardPanel wizard={wizard} id="basics">
          {review && <div className="notice-line">{text.reviewNotice}</div>}
          <label>
            {text.name}
            <input
              required
              maxLength={SKILL_LIMITS.name}
              value={form.name}
              placeholder={text.namePlaceholder}
              onChange={(event) => set("name", event.target.value)}
            />
          </label>
          <SkillDetailsPanel
            skill={{
              name: form.name,
              aliases: names(form.aliases),
              level: form.level,
              target: form.target,
            }}
            outline={docs.outline}
            current={currentDetails}
            canAddCertification={certifications.length < SKILL_LIMITS.certifications}
            onAccept={accept}
          />
          <label>
            {text.aliases}
            <input
              value={form.aliases}
              placeholder={text.aliasesHint}
              onChange={(event) => set("aliases", event.target.value)}
            />
          </label>
          <div className="dual">
            <label>
              {text.level}
              <select
                value={form.level}
                onChange={(event) => set("level", event.target.value as typeof form.level)}
              >
                {levels}
              </select>
            </label>
            <label>
              {text.target}
              <select
                value={form.target}
                onChange={(event) => set("target", event.target.value as typeof form.target)}
              >
                {levels}
              </select>
            </label>
          </div>
          <label>
            {text.status}
            <select
              value={form.status}
              onChange={(event) => set("status", event.target.value as typeof form.status)}
            >
              {SKILL_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {copy.skillProfile.statuses[status]}
                </option>
              ))}
            </select>
          </label>
          <ColorPicker
            label={text.color}
            hint={text.colorHint}
            value={form.color}
            onChange={(color) => set("color", color)}
          />
        </WizardPanel>
        <WizardPanel wizard={wizard} id="goal">
          <label>
            {text.outcome}
            <input
              maxLength={SKILL_LIMITS.outcome}
              value={form.outcome}
              placeholder={text.outcomePlaceholder}
              onChange={(event) => set("outcome", event.target.value)}
            />
          </label>
          <MilestonesField
            rows={form.milestones}
            onChange={(rows: MilestoneRow[]) => set("milestones", rows)}
          />
          <fieldset className="checklist strategy-fields">
            <legend>{text.strategy}</legend>
            <p className="hint">{text.strategyHint}</p>
            <label>
              {text.strategyKind}
              <select
                value={form.strategyKind}
                onChange={(event) =>
                  set("strategyKind", event.target.value as typeof form.strategyKind)
                }
              >
                <option value="">{text.strategyNone}</option>
                {SKILL_STRATEGY_KINDS.map((kind) => (
                  <option key={kind} value={kind}>
                    {copy.skillProfile.strategyKinds[kind]}
                  </option>
                ))}
              </select>
            </label>
            {form.strategyKind === "certification" && (
              <CertificationsField
                certifications={form.certifications}
                onChange={(entries) => set("certifications", entries)}
              />
            )}
            {form.strategyKind && (
              <div className="dual">
                <label>
                  {text.strategyDescription}
                  <input
                    maxLength={SKILL_LIMITS.strategyText}
                    value={form.strategyDescription}
                    placeholder={text.strategyDescriptionPlaceholder}
                    onChange={(event) => set("strategyDescription", event.target.value)}
                  />
                </label>
                <label>
                  {text.targetDate}
                  <input
                    type="date"
                    value={form.targetDate}
                    onChange={(event) => set("targetDate", event.target.value)}
                  />
                </label>
              </div>
            )}
          </fieldset>
        </WizardPanel>
        <WizardPanel wizard={wizard} id="knowledge">
          <KnowledgeField links={links} hint={copy.knowledge.field.skillHint}>
            <KnowledgeSuggestions
              skill={{
                name: form.name,
                aliases: names(form.aliases),
                level: form.level,
                target: form.target,
              }}
              links={links}
            />
          </KnowledgeField>
          <SkillDocsField docs={docs} />
        </WizardPanel>
        <WizardPanel wizard={wizard} id="questions">
          <SkillQuestionsField
            questions={questions}
            skill={{
              skillId: skill?.id ?? null,
              name: form.name,
              aliases: names(form.aliases),
              level: form.level,
              target: form.target,
              outcome: form.outcome,
            }}
            onQuiz={() => setQuizzing(true)}
          />
        </WizardPanel>
        <WizardPanel wizard={wizard} id="evidence">
          <fieldset className="checklist">
            <legend>{text.experience}</legend>
            {experience.length === 0 && <p className="hint">{text.noExperience}</p>}
            {experience.map((entry) => (
              <label key={entry.id} className="checkrow">
                <input
                  type="checkbox"
                  checked={form.experienceIds.includes(entry.id)}
                  onChange={() => toggle(entry.id)}
                />
                <span>
                  {experienceTitle(entry)}
                  <small className="hint"> {period(copy, entry)}</small>
                </span>
              </label>
            ))}
          </fieldset>
          <label>
            {text.evidenceNote}
            <textarea
              rows={3}
              maxLength={SKILL_LIMITS.evidenceNote}
              value={form.evidenceNote}
              placeholder={text.evidencePlaceholder}
              onChange={(event) => set("evidenceNote", event.target.value)}
            />
          </label>
        </WizardPanel>
      </form>
      {quizzing && skill && (
        <QuizScreen
          color={skill.color}
          decks={[{ id: "skill", name: skill.name, items: questions.stored }]}
          onAnswer={questions.answer}
          onExit={() => setQuizzing(false)}
        />
      )}
      {moving && skill && (
        <MoveSkillDialog skill={skill} onClose={() => setMoving(false)} onMoved={onClose} />
      )}
    </Dialog>
  );
}
