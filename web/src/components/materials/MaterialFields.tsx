import {
  MATERIAL_LIMITS,
  materialSaveSchema,
  tagKey,
  type Material,
  type MaterialTag,
} from "@llmon/shared";
import type { Copy } from "@llmon/shared";
import { usePreferences } from "../../lib/preferences";
import { LinkPicker } from "./LinkPicker";
import { TagInput } from "./TagInput";

/** A material as the learner edits it. */
export type MaterialDraft = {
  label: string;
  text: string;
  tags: string[];
  skillIds: string[];
  roleIds: string[];
};
export type MaterialProblems = Partial<Record<"label" | "text" | "tags", string>>;

export function draftOf(material: Material): MaterialDraft {
  return {
    label: material.label,
    text: material.text,
    tags: material.tags.map((tag) => tag.name),
    skillIds: [...material.skillIds],
    roleIds: [...material.roleIds],
  };
}

const sameList = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((entry, index) => entry === b[index]);

/** Whether a draft still says what the stored material says. */
export function sameDraft(a: MaterialDraft, b: MaterialDraft): boolean {
  return (
    a.label.trim() === b.label.trim() &&
    a.text === b.text &&
    sameList(a.tags.map(tagKey), b.tags.map(tagKey)) &&
    sameList([...a.skillIds].sort(), [...b.skillIds].sort()) &&
    sameList([...a.roleIds].sort(), [...b.roleIds].sort())
  );
}

/** The problems that keep a draft from being saved, worded for the fields. */
export function checkMaterial(copy: Copy, draft: MaterialDraft): MaterialProblems {
  const parsed = materialSaveSchema.safeParse(draft);
  if (parsed.success) {
    return {};
  }
  const text = copy.materials.fields;
  const problems: MaterialProblems = {};
  for (const issue of parsed.error.issues) {
    const field = issue.path[0];
    if (field === "label") {
      problems.label =
        issue.message === "required" ? text.required : text.tooLong(MATERIAL_LIMITS.label);
    } else if (field === "text") {
      problems.text = text.tooLong(MATERIAL_LIMITS.text);
    } else if (field === "tags") {
      problems.tags =
        issue.message === "too_many"
          ? text.tooManyTags(MATERIAL_LIMITS.tags)
          : text.tooLong(MATERIAL_LIMITS.tag);
    }
  }
  return problems;
}

type FieldsProps = {
  id: string;
  value: MaterialDraft;
  problems: MaterialProblems;
  onChange: (next: MaterialDraft, changed: keyof MaterialDraft) => void;
};

/**
 * A material's label and text. The text is plain text: it is shown with its line breaks, never
 * as HTML or Markdown.
 */
export function MaterialNoteFields({ id, value, problems, onChange }: FieldsProps) {
  const { copy } = usePreferences();
  const text = copy.materials.fields;
  const change = <K extends keyof MaterialDraft>(field: K, next: MaterialDraft[K]) =>
    onChange({ ...value, [field]: next }, field);
  return (
    <div className="form material-fields">
      <label htmlFor={`${id}-label`}>{text.label}</label>
      <input
        id={`${id}-label`}
        value={value.label}
        maxLength={MATERIAL_LIMITS.label + 20}
        aria-invalid={Boolean(problems.label) || undefined}
        aria-describedby={problems.label ? `${id}-label-error` : undefined}
        onChange={(event) => change("label", event.target.value)}
      />
      {problems.label && (
        <small id={`${id}-label-error`} className="danger">
          {problems.label}
        </small>
      )}
      <label htmlFor={`${id}-text`}>{text.text}</label>
      <textarea
        id={`${id}-text`}
        className="material-text"
        value={value.text}
        rows={9}
        aria-invalid={Boolean(problems.text) || undefined}
        aria-describedby={problems.text ? `${id}-text-error` : undefined}
        onChange={(event) => change("text", event.target.value)}
      />
      {problems.text && (
        <small id={`${id}-text-error`} className="danger">
          {problems.text}
        </small>
      )}
    </div>
  );
}

/** A material's tags, and with `links` its skills and roles. */
export function MaterialTagFields({
  id,
  value,
  problems,
  knownTags,
  onChange,
  links = false,
}: FieldsProps & { knownTags: readonly MaterialTag[]; links?: boolean }) {
  const { copy } = usePreferences();
  const text = copy.materials.fields;
  const change = <K extends keyof MaterialDraft>(field: K, next: MaterialDraft[K]) =>
    onChange({ ...value, [field]: next }, field);
  return (
    <div className="form material-fields">
      <label htmlFor={`${id}-tags`}>{text.tags}</label>
      <TagInput
        id={`${id}-tags`}
        value={value.tags}
        known={knownTags}
        invalid={Boolean(problems.tags)}
        onChange={(tags) => change("tags", tags)}
      />
      {problems.tags && <small className="danger">{problems.tags}</small>}
      {links && (
        <LinkPicker
          skillIds={value.skillIds}
          roleIds={value.roleIds}
          onSkills={(skillIds) => change("skillIds", skillIds)}
          onRoles={(roleIds) => change("roleIds", roleIds)}
        />
      )}
    </div>
  );
}
