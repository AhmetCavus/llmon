import { useCallback, useState } from "react";
import {
  reaches,
  REQUIREMENT_CATEGORIES,
  REQUIREMENT_CHOICES,
  requirementId,
  requirementMet,
  roleKnowledge,
  ROLE_LIMITS,
  ROLE_RELATIONS,
  ROLE_TARGETS,
  toApiError,
  type DraftRequirement,
  type RequirementCategory,
  type RequirementChoice,
  type RoleJob,
  type RoleOrigin,
  type RoleRelation,
  type RoleSave,
  type RoleTarget,
  type Skill,
  type SkillRole,
} from "@llmon/shared";
import { useSelectedConcept } from "../../lib/conceptMotion";
import { useKnowledgeLinks } from "../../lib/knowledgeLinks";
import { useLearning } from "../../lib/learning";
import { useNotice } from "../../lib/notice";
import { usePreferences } from "../../lib/preferences";
import { useModelJob } from "../../lib/useModelJob";
import { confirmAction, Dialog, DialogAction } from "../Dialog";
import { Icon } from "../Icon";
import { useWizard, WizardNav, WizardPanel } from "../Wizard";
import { KnowledgeField } from "../knowledge/KnowledgeField";
import { KnowledgeIcon, RoleIcon } from "./ConceptIcon";
import { JobProgress } from "./JobProgress";

/** One requirement as the dialog edits it. `replaces` is the stored id it started as. */
type Row = {
  key: string;
  replaces?: string;
  skill: string;
  text: string;
  category: RequirementCategory;
  mandatory: boolean;
  target: RoleTarget;
  origin: RoleOrigin;
  sources: number;
  /** How many sources the draft that suggested it had; 0 when unknown. */
  sourceTotal: number;
  choice: RequirementChoice;
  skillId: string | null;
  /** The link is the model's proposal. */
  suggested: boolean;
  raiseTarget: boolean;
};

let next = 0;
const newKey = () => `requirement-${++next}`;

const storedRow = (requirement: SkillRole["requirements"][number]): Row => ({
  key: requirement.id,
  replaces: requirement.id,
  skill: requirement.skill,
  text: requirement.text,
  category: requirement.category,
  mandatory: requirement.mandatory,
  target: requirement.target,
  origin: requirement.origin,
  sources: requirement.sources,
  sourceTotal: 0,
  choice: requirement.skillId ? "link" : "unlinked",
  skillId: requirement.skillId,
  suggested: false,
  raiseTarget: false,
});

/** A drafted requirement: linked when llmon found the skill, else a learning goal if required. */
const draftedRow = (requirement: DraftRequirement, sourceTotal: number): Row => ({
  key: newKey(),
  skill: requirement.skill,
  text: requirement.text,
  category: requirement.category,
  mandatory: requirement.mandatory,
  target: requirement.target,
  origin: requirement.origin,
  sources: requirement.sources,
  sourceTotal,
  choice: requirement.skillId ? "link" : requirement.mandatory ? "new" : "unlinked",
  skillId: requirement.skillId,
  suggested: requirement.suggested,
  raiseTarget: false,
});

const rowId = (row: Pick<Row, "category" | "skill">) => requirementId(row.category, row.skill);

/**
 * Add or edit a role: its name, whether the learner holds it or aims for it, and its
 * requirements. llmon can suggest requirements from its model's knowledge or from pasted job
 * ads and the learner's project briefs; every suggestion stays a row in this review until the
 * learner saves the role, and only then are links, new learning goals and raised targets
 * stored. Without a model, the role is built by hand. The role's knowledge is stored after it:
 * when that fails, the dialog stays open on the stored role. The inputs are divided into four
 * steps (`useWizard`); a finished draft opens the requirements it added.
 */
export function RoleDialog({
  role: opened,
  onClose,
  onOpen,
}: {
  role: SkillRole | null;
  onClose: () => void;
  /** Opens another role, for example the existing one after a duplicate name. */
  onOpen: (id: string) => void;
}) {
  const { copy } = usePreferences();
  const { notify } = useNotice();
  const { session, skills, knowledge, briefs, model, refresh, failure } = useLearning();
  const text = copy.roles.dialog;
  /** Set once a new role is stored while the dialog stays open, so saving again updates it. */
  const [stored, setStored] = useState<SkillRole | null>(null);
  const role = stored ?? opened;
  const links = useKnowledgeLinks("role", opened?.id ?? null);
  useSelectedConcept(opened?.id ?? null);
  const [name, setName] = useState(role?.name ?? "");
  const [relation, setRelation] = useState<RoleRelation>(role?.relation ?? "current");
  const [description, setDescription] = useState(role?.description ?? "");
  const [rows, setRows] = useState<Row[]>(() => (role?.requirements ?? []).map(storedRow));
  const [seniority, setSeniority] = useState("");
  const [focus, setFocus] = useState("");
  const [texts, setTexts] = useState<string[]>([]);
  const [briefIds, setBriefIds] = useState<ReadonlySet<string>>(new Set());
  const [drafted, setDrafted] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [duplicate, setDuplicate] = useState<{ id: string; name: string } | null>(null);
  const analysed = briefs.filter((brief) => brief.total > 0);
  const available = Boolean(model?.available);

  const wizard = useWizard({
    steps: [
      { id: "basics", title: text.steps.basics },
      { id: "suggestions", title: text.steps.suggestions },
      { id: "requirements", title: text.steps.requirements },
      { id: "knowledge", title: text.steps.knowledge },
    ],
    isNew: !role,
  });
  const { advance } = wizard;

  const update = (key: string, patch: Partial<Row>) =>
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));

  const onFinished = useCallback(
    (job: RoleJob) => {
      if (job.state !== "done" || !job.draft) {
        return;
      }
      const draft = job.draft;
      setRows((current) => {
        const known = new Set(current.map(rowId));
        const added = draft.requirements
          .filter((requirement) => !known.has(requirement.id))
          .map((requirement) => draftedRow(requirement, draft.sourceCount));
        setDrafted(added.length);
        return [...current, ...added].slice(0, ROLE_LIMITS.requirements);
      });
      advance("suggestions", "requirements");
    },
    [advance],
  );
  const poll = useCallback((id: string) => session.api.roleJob(id), [session.api]);
  const cancelJob = useCallback((id: string) => session.api.cancelRoleJob(id), [session.api]);
  const task = useModelJob(poll, cancelJob, onFinished);

  async function draft() {
    setError("");
    setDrafted(null);
    if (!name.trim()) {
      setError(text.needsName);
      wizard.open("basics");
      return;
    }
    try {
      task.follow(
        await session.api.draftRole({
          name,
          seniority,
          focus,
          texts: texts.map((entry) => entry.trim()).filter(Boolean),
          briefIds: [...briefIds],
        }),
      );
    } catch (failed) {
      setError(failure(failed));
    }
  }

  async function save() {
    setBusy(true);
    setError("");
    setDuplicate(null);
    const input: RoleSave = {
      name,
      relation,
      description,
      requirements: rows
        .filter((row) => row.skill.trim())
        .map((row) => ({
          ...(row.replaces ? { replaces: row.replaces } : {}),
          skill: row.skill,
          text: row.text,
          category: row.category,
          mandatory: row.mandatory,
          target: row.target,
          origin: row.origin,
          sources: row.sources,
          choice: row.choice === "link" && !row.skillId ? "unlinked" : row.choice,
          skillId: row.choice === "link" ? row.skillId : null,
          raiseTarget: row.choice === "link" && row.raiseTarget,
        })),
    };
    try {
      const saved = role
        ? await session.api.updateRole(role.id, input)
        : await session.api.saveRole(input);
      let notStored = "";
      try {
        await links.save(saved.role.id);
      } catch (failed) {
        notStored = copy.knowledge.field.notStored(failure(failed));
      }
      await refresh("roles", "skills", "knowledge");
      if (notStored) {
        // New learning goals are links now; saving again must not ask for them twice.
        setStored(saved.role);
        setRows(saved.role.requirements.map(storedRow));
        setError(notStored);
        setBusy(false);
        return;
      }
      notify(
        saved.addedSkillIds.length > 0
          ? `${text.saved} ${text.added(saved.addedSkillIds.length)}`
          : text.saved,
      );
      onClose();
    } catch (failed) {
      const apiError = toApiError(failed);
      if (apiError.code === "duplicate" && apiError.details.existingId) {
        const id = String(apiError.details.existingId);
        const existing = String(apiError.details.existingName ?? name);
        setDuplicate({ id, name: existing });
        setError(text.duplicate(existing));
      } else {
        setError(failure(failed));
      }
      setBusy(false);
    }
  }

  async function remove() {
    if (!role || !confirmAction(text.removeConfirm(role.name))) {
      return;
    }
    setBusy(true);
    try {
      await session.api.removeRole(role.id);
      await refresh("roles", "knowledge");
      notify(text.removed);
      onClose();
    } catch (failed) {
      setError(failure(failed));
      setBusy(false);
    }
  }

  const close = () => {
    void task.cancel();
    onClose();
  };

  // What the role's skills bring along, as the requirements are in the dialog now.
  const throughSkills = roleKnowledge(
    {
      id: "",
      requirements: rows.map((row) => ({
        ...row,
        id: "",
        skillId: row.choice === "link" ? row.skillId : null,
      })),
    },
    knowledge.filter((item) => !links.rows.some((row) => row.id === item.id)),
  );
  const skillNames = (ids: readonly string[]) =>
    skills
      .filter((skill) => ids.includes(skill.id))
      .map((skill) => skill.name)
      .join(", ");

  return (
    <Dialog
      title={opened ? text.editTitle : text.addTitle}
      icon={<RoleIcon size={32} />}
      onClose={close}
      wide
      actions={
        <>
          {role && (
            <DialogAction
              icon="trash"
              label={text.remove}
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
            disabled={busy || task.running}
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
      <form className="form role-form" {...wizard.formProps(() => void save())}>
        <WizardPanel wizard={wizard} id="basics">
          <div className="dual">
            <label>
              {text.name}
              <input
                required
                maxLength={ROLE_LIMITS.name}
                value={name}
                placeholder={text.namePlaceholder}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <label>
              {copy.roles.relation}
              <select
                value={relation}
                onChange={(event) => setRelation(event.target.value as RoleRelation)}
              >
                {ROLE_RELATIONS.map((entry) => (
                  <option key={entry} value={entry}>
                    {copy.roles.relations[entry]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label>
            {text.description}
            <input
              maxLength={ROLE_LIMITS.description}
              value={description}
              placeholder={text.descriptionPlaceholder}
              onChange={(event) => setDescription(event.target.value)}
            />
          </label>
        </WizardPanel>
        <WizardPanel wizard={wizard} id="suggestions">
          <h3>{text.draftHeading}</h3>
          <p className="hint">{text.draftLead}</p>
          {!available && (
            <p className="notice-line" role="note">
              {text.unavailable}
            </p>
          )}
          <div className="dual">
            <label>
              {text.seniority}
              <input
                maxLength={ROLE_LIMITS.seniority}
                value={seniority}
                placeholder={text.seniorityPlaceholder}
                onChange={(event) => setSeniority(event.target.value)}
              />
            </label>
            <label>
              {text.focus}
              <input
                maxLength={ROLE_LIMITS.focus}
                value={focus}
                placeholder={text.focusPlaceholder}
                onChange={(event) => setFocus(event.target.value)}
              />
            </label>
          </div>
          <fieldset className="checklist">
            <legend>{text.texts}</legend>
            {texts.map((entry, index) => (
              <div className="role-text" key={index}>
                <label>
                  {text.textLabel(index + 1)}
                  <textarea
                    rows={4}
                    maxLength={ROLE_LIMITS.text}
                    value={entry}
                    placeholder={text.textPlaceholder}
                    onChange={(event) =>
                      setTexts((current) =>
                        current.map((value, at) => (at === index ? event.target.value : value)),
                      )
                    }
                  />
                </label>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={text.removeText}
                  title={text.removeText}
                  onClick={() => setTexts((current) => current.filter((_, at) => at !== index))}
                >
                  <Icon name="close" size={14} />
                </button>
              </div>
            ))}
            <div className="actionsrow">
              <button
                type="button"
                className="chip edu-small"
                disabled={texts.length >= ROLE_LIMITS.texts}
                onClick={() => setTexts((current) => [...current, ""])}
              >
                <Icon name="plus" size={13} /> {text.addText}
              </button>
              <small className="hint">{text.textsNotStored}</small>
            </div>
          </fieldset>
          <fieldset className="checklist">
            <legend>{text.briefs}</legend>
            {analysed.length === 0 && <p className="hint">{text.noBriefs}</p>}
            {analysed.map((brief) => (
              <label key={brief.id} className="checkrow">
                <input
                  type="checkbox"
                  checked={briefIds.has(brief.id)}
                  disabled={!briefIds.has(brief.id) && briefIds.size >= ROLE_LIMITS.briefs}
                  onChange={() =>
                    setBriefIds((current) => {
                      const nextIds = new Set(current);
                      if (!nextIds.delete(brief.id)) {
                        nextIds.add(brief.id);
                      }
                      return nextIds;
                    })
                  }
                />
                <span>{brief.title}</span>
              </label>
            ))}
          </fieldset>
          <div className="actionsrow">
            <button
              type="button"
              className="btn"
              disabled={!available || task.running}
              onClick={() => void draft()}
            >
              {text.draft}
            </button>
          </div>
          {task.job && task.job.state !== "done" && (
            <JobProgress
              job={task.job}
              text={
                task.job.step >= 3
                  ? copy.model.roleLinking
                  : task.job.step === 2
                    ? copy.model.roleMerging
                    : copy.model.roleGathering
              }
              onCancel={() => void task.cancel()}
            />
          )}
        </WizardPanel>
        <WizardPanel wizard={wizard} id="requirements">
          {drafted !== null && (
            <p className="hint" role="status">
              {text.drafted(drafted)} {copy.model.suggestionsNote}
            </p>
          )}

          <fieldset className="checklist role-requirements">
            <legend>{text.requirementsHeading}</legend>
            {rows.length === 0 && <p className="hint">{text.requirementsEmpty}</p>}
            {rows.map((row) => (
              <RequirementRow
                key={row.key}
                row={row}
                skills={skills}
                onChange={(patch) => update(row.key, patch)}
                onRemove={() =>
                  setRows((current) => current.filter((entry) => entry.key !== row.key))
                }
              />
            ))}
            <div className="actionsrow">
              <button
                type="button"
                className="chip edu-small"
                disabled={rows.length >= ROLE_LIMITS.requirements}
                onClick={() =>
                  setRows((current) => [
                    ...current,
                    {
                      key: newKey(),
                      skill: "",
                      text: "",
                      category: "technical",
                      mandatory: true,
                      target: "independent",
                      origin: "manual",
                      sources: 0,
                      sourceTotal: 0,
                      choice: "unlinked",
                      skillId: null,
                      suggested: false,
                      raiseTarget: false,
                    },
                  ])
                }
              >
                <Icon name="plus" size={13} /> {text.addRequirement}
              </button>
            </div>
          </fieldset>
        </WizardPanel>
        <WizardPanel wizard={wizard} id="knowledge">
          <KnowledgeField links={links} hint={copy.knowledge.field.roleHint}>
            {throughSkills.length > 0 && (
              <div className="knowledge-through">
                <strong>{copy.knowledge.field.throughSkills}</strong>
                <p className="hint">{copy.knowledge.field.throughHint}</p>
                <ul className="knowledge-chips">
                  {throughSkills.map(({ item, skillIds }) => (
                    <li className="edu-tag" key={item.id}>
                      <KnowledgeIcon state={item.state} size={14} />
                      {copy.knowledge.field.via(item.name, skillNames(skillIds))}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </KnowledgeField>
        </WizardPanel>
      </form>
    </Dialog>
  );
}

/** One requirement in the review: what it asks, where it came from and which skill it uses. */
function RequirementRow({
  row,
  skills,
  onChange,
  onRemove,
}: {
  row: Row;
  skills: readonly Skill[];
  onChange: (patch: Partial<Row>) => void;
  onRemove: () => void;
}) {
  const { copy } = usePreferences();
  const text = copy.roles.dialog;
  const levels = copy.skillProfile.levels;
  const byId = new Map(skills.map((skill) => [skill.id, skill]));
  const linked = row.skillId ? byId.get(row.skillId) : undefined;
  const below = row.choice === "link" && linked && !reaches(linked.target, row.target);
  const covered =
    row.choice === "link" && linked
      ? requirementMet({ skillId: linked.id, target: row.target }, byId)
      : null;
  const sorted = [...skills].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div className={`role-requirement ${row.choice === "skip" ? "is-skipped" : ""}`}>
      <div className="role-requirement-head">
        <input
          required
          maxLength={ROLE_LIMITS.requirementSkill}
          value={row.skill}
          placeholder={text.skillPlaceholder}
          aria-label={text.skill}
          onChange={(event) => onChange({ skill: event.target.value })}
        />
        <button
          type="button"
          className="icon-btn"
          aria-label={text.removeRequirement}
          title={text.removeRequirement}
          onClick={onRemove}
        >
          <Icon name="close" size={14} />
        </button>
        <span className="role-requirement-tags">
          {row.origin === "knowledge" && <span className="edu-tag review">{text.suggested}</span>}
          {row.suggested && row.choice === "link" && (
            <span className="edu-tag review">{text.suggestedLink}</span>
          )}
          {row.sources > 0 && (
            <span className="edu-tag">
              {text.namedBy(row.sources, row.sourceTotal || row.sources)}
            </span>
          )}
          {covered !== null && (
            <span className={`edu-tag ${covered ? "known" : ""}`}>
              {covered ? text.covered : text.notCovered}
            </span>
          )}
        </span>
      </div>
      {row.text && row.text !== row.skill && <p className="hint">{row.text}</p>}
      <div className="role-requirement-fields">
        <label>
          {text.category}
          <select
            value={row.category}
            onChange={(event) => onChange({ category: event.target.value as RequirementCategory })}
          >
            {REQUIREMENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {copy.review.categories[category]}
              </option>
            ))}
          </select>
        </label>
        <label>
          {text.target}
          <select
            value={row.target}
            onChange={(event) => onChange({ target: event.target.value as RoleTarget })}
          >
            {ROLE_TARGETS.map((level) => (
              <option key={level} value={level}>
                {levels[level]}
              </option>
            ))}
          </select>
        </label>
        <label>
          {text.choice}
          <select
            value={row.choice}
            onChange={(event) =>
              onChange({ choice: event.target.value as RequirementChoice, suggested: false })
            }
          >
            {REQUIREMENT_CHOICES.map((choice) => (
              <option
                key={choice}
                value={choice}
                disabled={choice === "link" && skills.length === 0}
              >
                {text.choices[choice]}
              </option>
            ))}
          </select>
        </label>
        {row.choice === "link" && (
          <label>
            {text.linkedSkill}
            <select
              required
              value={row.skillId ?? ""}
              onChange={(event) =>
                onChange({ skillId: event.target.value || null, suggested: false })
              }
            >
              <option value="">{text.pickSkill}</option>
              {sorted.map((skill) => (
                <option key={skill.id} value={skill.id}>
                  {skill.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="checkrow">
          <input
            type="checkbox"
            checked={row.mandatory}
            onChange={(event) => onChange({ mandatory: event.target.checked })}
          />
          {text.mandatory}
        </label>
      </div>
      {below && linked && (
        <label className="checkrow role-raise">
          <input
            type="checkbox"
            checked={row.raiseTarget}
            onChange={(event) => onChange({ raiseTarget: event.target.checked })}
          />
          <span>
            {text.targets(levels[row.target], levels[linked.target])} · {text.raiseTarget}
          </span>
        </label>
      )}
    </div>
  );
}
