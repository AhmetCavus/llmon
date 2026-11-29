import { useState, type FormEvent } from "react";
import {
  SKILL_COLORS,
  SKILL_LEVELS,
  SKILL_LIMITS,
  SKILL_STATUSES,
  SKILL_STRATEGY_KINDS,
  toApiError,
  type SkillColor,
  type SkillStrategyKind,
  type Skill,
  type SkillInput,
} from "@llmon/shared";
import { useLearning } from "../../lib/learning";
import { useNotice } from "../../lib/notice";
import { usePreferences } from "../../lib/preferences";
import { confirmAction, Dialog } from "../Dialog";
import { goalClass } from "./GoalTag";
import { experienceTitle, names, period } from "./parts";

/**
 * Add, edit or review a skill, as the design kit's skill modal. A skill that needs review
 * opens with a notice asking the learner to confirm their level or defer it. The optional
 * strategic goal is what the goal's weekly plans work toward.
 */
export function SkillDialog({
  skill,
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
  const { session, experience, refresh, failure } = useLearning();
  const text = copy.skillProfile.dialog;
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
    certification: skill?.strategy?.certification ?? "",
    strategyDescription: skill?.strategy?.description ?? "",
    targetDate: skill?.strategy?.targetDate ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [duplicate, setDuplicate] = useState<{ id: string; name: string } | null>(null);
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setDuplicate(null);
    const { strategyKind, certification, strategyDescription, targetDate, color, ...fields } = form;
    const input: SkillInput = {
      ...fields,
      ...(color ? { color } : {}),
      aliases: names(form.aliases),
      strategy: strategyKind
        ? {
            kind: strategyKind,
            certification: strategyKind === "certification" ? certification : "",
            description: strategyDescription,
            targetDate,
          }
        : null,
    };
    try {
      if (skill) {
        await session.api.updateSkill(skill.id, input);
      } else {
        await session.api.createSkill(input);
      }
      await refresh("skills", "briefs");
      notify(text.saved);
      onClose();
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
      await refresh("skills", "briefs", "sessions", "resources");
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
      onClose={onClose}
    >
      <form className="form" onSubmit={save}>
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
        <label>
          {text.outcome}
          <input
            maxLength={SKILL_LIMITS.outcome}
            value={form.outcome}
            placeholder={text.outcomePlaceholder}
            onChange={(event) => set("outcome", event.target.value)}
          />
        </label>
        <fieldset className="color-picker">
          <legend>{text.color}</legend>
          <div className="color-swatches">
            {SKILL_COLORS.map((color) => (
              <label key={color} className={`color-swatch ${goalClass(color)}`}>
                <input
                  type="radio"
                  name="skill-color"
                  value={color}
                  checked={form.color === color}
                  onChange={() => set("color", color)}
                />
                <span aria-hidden="true" />
                <span className="sr-only">{copy.skillProfile.colors[color]}</span>
              </label>
            ))}
          </div>
          <small className="hint">{text.colorHint}</small>
        </fieldset>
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
            <label>
              {text.certification}
              <input
                maxLength={SKILL_LIMITS.certification}
                value={form.certification}
                placeholder={text.certificationPlaceholder}
                onChange={(event) => set("certification", event.target.value)}
              />
              <small className="hint">{text.certificationHint}</small>
            </label>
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
        {error && (
          <p className="alert error" role="alert">
            {error}{" "}
            {duplicate && (
              <button type="button" className="linkbtn" onClick={() => onOpen(duplicate.id)}>
                {text.openExisting}
              </button>
            )}
          </p>
        )}
        <footer>
          <button className="btn primary" type="submit" disabled={busy}>
            {text.save}
          </button>
          <button className="btn" type="button" onClick={onClose} disabled={busy}>
            {copy.common.cancel}
          </button>
          {skill && (
            <button className="btn danger push-end" type="button" onClick={remove} disabled={busy}>
              {text.remove}
            </button>
          )}
        </footer>
      </form>
    </Dialog>
  );
}
