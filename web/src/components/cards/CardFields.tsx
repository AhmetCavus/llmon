import {
  CARD_LIMITS,
  SCENE_LIMITS,
  cardSaveSchema,
  type Card,
  type CardSave,
  type Copy,
  type Skill,
  type SkillColor,
} from "@llmon/shared";
import { ColorPicker } from "../learn/ColorPicker";
import { useLearning } from "../../lib/learning";
import { usePreferences } from "../../lib/preferences";
import { experienceTitle } from "../learn/parts";

export type CardProblems = Partial<Record<"term" | "description" | "scene", string>>;

/** What keeps a card from being saved, worded for its fields. */
export function checkCard(copy: Copy, card: CardSave): CardProblems {
  const parsed = cardSaveSchema.safeParse(card);
  const problems: CardProblems = {};
  for (const issue of parsed.success ? [] : parsed.error.issues) {
    const field = issue.path[0];
    if (field === "scene") {
      problems.scene = copy.cards.fields.tooLong(SCENE_LIMITS.line);
    }
    if (field === "term" || field === "description") {
      const isMissing = issue.message === "required";
      const text = copy.cards.fields;
      problems[field] ??= isMissing ? text.required[field] : text.tooLong(CARD_LIMITS[field]);
    }
  }
  return problems;
}

/** Where the learner used what is on the card: one of their experience entries, or none. */
export function ExperienceSelect({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (id: string | null) => void;
}) {
  const { copy } = usePreferences();
  const { experience } = useLearning();
  if (experience.length === 0) {
    return null;
  }
  return (
    <label>
      {copy.cards.fields.experience}
      <select value={value ?? ""} onChange={(event) => onChange(event.target.value || null)}>
        <option value="">{copy.cards.fields.noExperience}</option>
        {experience.map((entry) => (
          <option key={entry.id} value={entry.id}>
            {experienceTitle(entry)}
          </option>
        ))}
      </select>
    </label>
  );
}

export const skillOf = (skills: readonly Skill[], { skillId }: Pick<Card, "skillId">) =>
  skills.find((skill) => skill.id === skillId) ?? null;

/** The skill a card or question belongs to, or none. */
export function SkillSelect({
  value,
  onChange,
  ...field
}: {
  value: string | null;
  onChange: (id: string | null) => void;
  "data-key"?: string;
}) {
  const { copy, locale } = usePreferences();
  const { skills } = useLearning();
  const byName = [...skills].sort((a, b) => a.name.localeCompare(b.name, locale));
  return (
    <label>
      {copy.cards.fields.skill}
      <select
        {...field}
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value || null)}
      >
        <option value="">{copy.cards.fields.noSkill}</option>
        {byName.map((skill) => (
          <option key={skill.id} value={skill.id}>
            {skill.name}
          </option>
        ))}
      </select>
    </label>
  );
}

/** A card's own colour, or its skill's by default. */
export function CardColorPicker({
  value,
  skillId,
  onChange,
}: {
  value: SkillColor | null;
  skillId: string | null;
  onChange: (color: SkillColor | null) => void;
}) {
  const { copy } = usePreferences();
  const { skills } = useLearning();
  const text = copy.cards.fields;
  const skill = skillOf(skills, { skillId });
  return (
    <ColorPicker
      label={text.color}
      value={value}
      inherited={{
        label: skill ? text.skillColor(skill.name) : text.noColor,
        color: skill?.color ?? null,
        onPick: () => onChange(null),
      }}
      onChange={onChange}
    />
  );
}
