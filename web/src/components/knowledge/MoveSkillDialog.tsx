import {
  KNOWLEDGE_KINDS,
  knowledgeKey,
  requirementMet,
  SKILL_HOLDINGS,
  toApiError,
  type KnowledgeKind,
  type Skill,
} from "@llmon/shared";
import { useState, type FormEvent } from "react";
import { useLearning } from "../../lib/learning";
import { useNotice } from "../../lib/notice";
import { usePreferences } from "../../lib/preferences";
import { Dialog } from "../Dialog";
import { KnowledgeIcon, SkillIcon } from "../learn/ConceptIcon";

/**
 * Turns a skill into knowledge of other skills. Names everything the move drops and each role
 * whose requirement becomes open. The server refuses it while the skill holds sessions,
 * resources or documentation; the dialog then says which.
 */
export function MoveSkillDialog({
  skill,
  onClose,
  onMoved,
}: {
  skill: Skill;
  onClose: () => void;
  onMoved: () => void;
}) {
  const { copy, locale } = usePreferences();
  const { notify } = useNotice();
  const { session, skills, roles, knowledge, refresh, failure } = useLearning();
  const text = copy.knowledge.move;
  const [kind, setKind] = useState<KnowledgeKind>("technology");
  const [skillIds, setSkillIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const others = skills
    .filter((entry) => entry.id !== skill.id)
    .sort((a, b) => a.name.localeCompare(b.name, locale, { sensitivity: "base" }));
  const own = new Map([[skill.id, skill]]);
  const opening = roles.filter((role) =>
    role.requirements.some((requirement) => requirementMet(requirement, own)),
  );
  const exists = knowledge.some((item) => item.key === knowledgeKey(skill.name));

  async function move(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await session.api.moveSkillToKnowledge({ skillId: skill.id, kind, skillIds });
      await refresh("skills", "roles", "briefs", "knowledge");
      notify(text.moved(skill.name));
      onMoved();
    } catch (failed) {
      const { code, details } = toApiError(failed);
      const held = String(details.holdings ?? "").split(",");
      const parts = SKILL_HOLDINGS.filter((holding) => held.includes(holding)).map(
        (holding) => text.holdings[holding],
      );
      setError(
        code === "skill_in_use"
          ? text.inUse(new Intl.ListFormat(locale).format(parts))
          : failure(failed),
      );
      setBusy(false);
    }
  }

  return (
    <Dialog
      title={text.title(skill.name)}
      icon={<KnowledgeIcon state="to_learn" size={32} />}
      onClose={onClose}
    >
      <form className="form" onSubmit={move}>
        <p className="hint">{text.lead}</p>
        <label>
          {text.kind}
          <select value={kind} onChange={(event) => setKind(event.target.value as KnowledgeKind)}>
            {KNOWLEDGE_KINDS.map((entry) => (
              <option key={entry} value={entry}>
                {copy.knowledge.kinds[entry]}
              </option>
            ))}
          </select>
        </label>
        <fieldset className="checklist">
          <legend>{text.skills}</legend>
          {others.length === 0 && <p className="hint">{text.noSkills}</p>}
          <div className="chip-row">
            {others.map((entry) => (
              <button
                type="button"
                key={entry.id}
                className="chip edu-small"
                aria-pressed={skillIds.includes(entry.id)}
                onClick={() =>
                  setSkillIds((current) =>
                    current.includes(entry.id)
                      ? current.filter((id) => id !== entry.id)
                      : [...current, entry.id],
                  )
                }
              >
                <SkillIcon color={entry.color} size={16} />
                {entry.name}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="notice-line">
          <p>{text.dropped}</p>
          {exists && <p>{text.exists(skill.name)}</p>}
          {opening.map((role) => (
            <p key={role.id}>{text.roleOpens(role.name)}</p>
          ))}
        </div>
        {error && (
          <p className="alert error" role="alert">
            {error}
          </p>
        )}
        <footer>
          <button className="btn primary" type="submit" disabled={busy}>
            {text.confirm}
          </button>
          <button className="btn" type="button" onClick={onClose} disabled={busy}>
            {copy.common.cancel}
          </button>
        </footer>
      </form>
    </Dialog>
  );
}
