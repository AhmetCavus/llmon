import { MATERIAL_LIMITS, suggestTags, tagKey, type MaterialTag } from "@llmon/shared";
import { useState, type KeyboardEvent } from "react";
import { usePreferences } from "../../lib/preferences";
import { Icon } from "../Icon";

/**
 * A material's tags: chips with a remove button and a field that adds what is typed on Enter
 * or a comma. Backspace in the empty field removes the last tag. While typing, the learner's
 * own tags that start the same way are offered, so "ex" finds "Exam".
 */
export function TagInput({
  id,
  value,
  known,
  onChange,
  invalid = false,
}: {
  id: string;
  value: readonly string[];
  known: readonly MaterialTag[];
  onChange: (tags: string[]) => void;
  invalid?: boolean;
}) {
  const { copy } = usePreferences();
  const text = copy.materials.fields;
  const [typed, setTyped] = useState("");
  const isFull = value.length >= MATERIAL_LIMITS.tags;
  const suggestions = suggestTags(known, typed, value).slice(0, 6);

  function add(name: string) {
    const tidy = name.replace(/\s+/g, " ").trim().slice(0, MATERIAL_LIMITS.tag);
    const key = tagKey(tidy);
    const isNew = key !== "" && !value.some((tag) => tagKey(tag) === key);
    if (isNew && !isFull) {
      onChange([...value, tidy]);
    }
    setTyped("");
  }

  function onKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      add(typed);
    } else if (event.key === "Backspace" && typed === "" && value.length > 0) {
      event.preventDefault();
      onChange(value.slice(0, -1));
    }
  }

  return (
    <div className="tag-input">
      <div className={`tag-input-field ${invalid ? "is-invalid" : ""}`}>
        {value.map((tag) => (
          <span className="tag-chip" key={tagKey(tag)}>
            {tag}
            <button
              type="button"
              onClick={() => onChange(value.filter((entry) => entry !== tag))}
              aria-label={text.removeTag(tag)}
              title={text.removeTag(tag)}
            >
              <Icon name="close" size={12} />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={typed}
          disabled={isFull}
          maxLength={MATERIAL_LIMITS.tag + 1}
          placeholder={isFull ? "" : text.addTag}
          aria-describedby={`${id}-hint`}
          aria-invalid={invalid || undefined}
          onChange={(event) => {
            const next = event.target.value;
            if (next.includes(",")) {
              add(next.replace(/,/g, ""));
            } else {
              setTyped(next);
            }
          }}
          onKeyDown={onKey}
          onBlur={(event) => {
            // Moving to a suggestion chooses it instead of what was typed so far.
            const next = event.relatedTarget as HTMLElement | null;
            const isSuggestion = Boolean(next?.closest(".tag-suggestions"));
            if (typed.trim() && !isSuggestion) {
              add(typed);
            }
          }}
        />
      </div>
      <small id={`${id}-hint`} className="meta">
        {isFull ? text.tooManyTags(MATERIAL_LIMITS.tags) : text.tagsHint}
      </small>
      {suggestions.length > 0 && (
        <div className="tag-suggestions" role="group" aria-label={text.suggestions}>
          {suggestions.map((tag) => (
            <button
              type="button"
              key={tag.key}
              className="chip edu-small"
              // Keep the field's text until the click has chosen the suggestion.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => add(tag.name)}
            >
              {tag.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
