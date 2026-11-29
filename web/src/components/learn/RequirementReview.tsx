import { useState, type FormEvent } from "react";
import {
  SKILL_LEVELS,
  findSkill,
  type Cite,
  type DecisionInput,
  type RequirementReview as Row,
  type SkillLevel,
} from "@llmon/shared";
import { useLearning } from "../../lib/learning";
import { usePreferences } from "../../lib/preferences";
import { experienceTitle, MatchTag, period } from "./parts";

const LEVELS = SKILL_LEVELS.filter((level) => level !== "unassessed");

/**
 * One requirement beside the profile evidence it cites, with the three decisions: confirm
 * prior experience, set a learning goal, or skip. Nothing changes until the learner saves.
 */
export function RequirementReview({
  row,
  onDecide,
}: {
  row: Row;
  onDecide: (input: DecisionInput) => Promise<boolean>;
}) {
  const { copy } = usePreferences();
  const { skills, experience } = useLearning();
  const text = copy.review;
  const { requirement, result, decision } = row;
  const skill = findSkill(skills, requirement.skill);
  const [choosing, setChoosing] = useState<"confirm" | "learn" | null>(null);
  const [busy, setBusy] = useState(false);
  const cited = result?.cites ?? [];
  const citedExperience = cited.filter((cite) => cite.kind === "experience").map((cite) => cite.id);
  const [form, setForm] = useState({
    level: (skill && skill.level !== "unassessed" ? skill.level : "practising") as SkillLevel,
    target: (skill?.target ?? "independent") as SkillLevel,
    outcome: skill?.outcome ?? "",
    evidenceNote: "",
    experienceIds: citedExperience,
  });

  async function decide(input: DecisionInput) {
    setBusy(true);
    const saved = await onDecide(input);
    setBusy(false);
    if (saved) {
      setChoosing(null);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void decide(
      choosing === "confirm"
        ? {
            kind: "confirm",
            level: form.level,
            experienceIds: form.experienceIds,
            evidenceNote: form.evidenceNote,
          }
        : { kind: "learn", target: form.target, outcome: form.outcome },
    );
  }

  const evidence = (cite: Cite) => {
    if (cite.kind === "experience") {
      const entry = experience.find((item) => item.id === cite.id);
      return entry ? (
        <li key={cite.id}>
          <strong>{experienceTitle(entry)}</strong>
          <small className="hint"> {period(copy, entry)}</small>
          {entry.description && <p>{entry.description.slice(0, 280)}</p>}
        </li>
      ) : (
        <li key={cite.id} className="hint">
          {text.missingEntry}
        </li>
      );
    }
    const cited = skills.find((item) => item.id === cite.id);
    return (
      <li key={cite.id}>
        {cited ? (
          <>
            <strong>{text.citedSkill(cited.name)}</strong>
            <small className="hint"> {copy.skillProfile.levels[cited.level]}</small>
          </>
        ) : (
          <span className="hint">{text.missingEntry}</span>
        )}
      </li>
    );
  };

  const levelOptions = LEVELS.map((level) => (
    <option key={level} value={level}>
      {copy.skillProfile.levels[level]}
    </option>
  ));
  const explanation = result ? result.note || text.rules[result.rule] : text.rules.unanswered;
  const decided =
    decision &&
    (decision.kind === "skip"
      ? text.decision.decided.skip
      : decision.kind === "confirm"
        ? text.decision.decided.confirm(copy.skillProfile.levels[skill?.level ?? "unassessed"])
        : text.decision.decided.learn(copy.skillProfile.levels[skill?.target ?? "independent"]));

  return (
    <article className="requirement split" aria-labelledby={`req-${requirement.id}`}>
      <div className="stack">
        <div className="actionsrow tags">
          <span className={`tag ${requirement.mandatory ? "accent" : ""}`}>
            {requirement.mandatory ? text.mandatory : text.optional}
          </span>
          <span className="tag">{text.categories[requirement.category]}</span>
          {result && <MatchTag state={result.state} />}
        </div>
        <h3 id={`req-${requirement.id}`}>{requirement.skill}</h3>
        {requirement.text !== requirement.skill && <p className="meta">“{requirement.text}”</p>}
        {explanation && <p>{explanation}</p>}
        {decided && !choosing ? (
          <div className="actionsrow">
            <span
              className={`edu-tag ${decision.kind === "skip" ? "" : decision.kind === "confirm" ? "known" : "active"}`}
            >
              {decided}
            </span>
            <button type="button" className="chip edu-small" onClick={() => setChoosing("confirm")}>
              {text.decision.change}
            </button>
          </div>
        ) : (
          !choosing && (
            <div className="actionsrow">
              <button
                type="button"
                className="btn"
                disabled={busy}
                onClick={() => setChoosing("confirm")}
              >
                {text.decision.confirm}
              </button>
              <button
                type="button"
                className="btn primary"
                disabled={busy}
                onClick={() => setChoosing("learn")}
              >
                {text.decision.learn}
              </button>
              <button
                type="button"
                className="btn"
                disabled={busy}
                onClick={() => void decide({ kind: "skip" })}
              >
                {text.decision.skip}
              </button>
            </div>
          )
        )}
        {choosing && (
          <form className="form decision" onSubmit={submit}>
            <div className="tabs edu-tabs" role="group">
              {(["confirm", "learn"] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  className="chip"
                  aria-pressed={choosing === kind}
                  onClick={() => setChoosing(kind)}
                >
                  {kind === "confirm" ? text.decision.confirmTitle : text.decision.learnTitle}
                </button>
              ))}
            </div>
            {choosing === "confirm" ? (
              <>
                <label>
                  {text.decision.level}
                  <select
                    value={form.level}
                    onChange={(event) =>
                      setForm({ ...form, level: event.target.value as SkillLevel })
                    }
                  >
                    {levelOptions}
                  </select>
                </label>
                {experience.length > 0 && (
                  <fieldset className="checklist">
                    <legend>{text.decision.evidence}</legend>
                    {experience.map((entry) => (
                      <label key={entry.id} className="checkrow">
                        <input
                          type="checkbox"
                          checked={form.experienceIds.includes(entry.id)}
                          onChange={() =>
                            setForm({
                              ...form,
                              experienceIds: form.experienceIds.includes(entry.id)
                                ? form.experienceIds.filter((id) => id !== entry.id)
                                : [...form.experienceIds, entry.id],
                            })
                          }
                        />
                        <span>{experienceTitle(entry)}</span>
                      </label>
                    ))}
                  </fieldset>
                )}
                <label>
                  {text.decision.evidenceNote}
                  <textarea
                    rows={2}
                    maxLength={900}
                    value={form.evidenceNote}
                    onChange={(event) => setForm({ ...form, evidenceNote: event.target.value })}
                  />
                </label>
              </>
            ) : (
              <>
                <label>
                  {text.decision.target}
                  <select
                    value={form.target}
                    onChange={(event) =>
                      setForm({ ...form, target: event.target.value as SkillLevel })
                    }
                  >
                    {levelOptions}
                  </select>
                </label>
                <label>
                  {text.decision.outcome}
                  <input
                    maxLength={200}
                    value={form.outcome}
                    placeholder={text.decision.outcomePlaceholder}
                    onChange={(event) => setForm({ ...form, outcome: event.target.value })}
                  />
                </label>
              </>
            )}
            <footer>
              <button type="submit" className="btn primary" disabled={busy}>
                {text.decision.save}
              </button>
              <button
                type="button"
                className="btn"
                disabled={busy}
                onClick={() => setChoosing(null)}
              >
                {copy.common.cancel}
              </button>
              <button
                type="button"
                className="btn push-end"
                disabled={busy}
                onClick={() => void decide({ kind: "skip" })}
              >
                {text.decision.skip}
              </button>
            </footer>
          </form>
        )}
      </div>
      <aside className="evidence-side" aria-label={text.evidenceHeading}>
        <span className="tiny">{text.evidenceHeading}</span>
        {cited.length === 0 ? (
          <p className="hint">{text.noEvidence}</p>
        ) : (
          <ul>{cited.map(evidence)}</ul>
        )}
      </aside>
    </article>
  );
}
