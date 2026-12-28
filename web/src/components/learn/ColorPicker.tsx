import { SKILL_COLORS, type SkillColor } from "@llmon/shared";
import { useId } from "react";
import { usePreferences } from "../../lib/preferences";
import { goalClass } from "./GoalTag";

/**
 * The ten goal colours as swatches. With `inherited`, a first one means "no colour of its own":
 * it is checked while `value` is null and shows the colour that then applies, or none.
 */
export function ColorPicker({
  label,
  hint,
  value,
  inherited,
  onChange,
}: {
  label: string;
  hint?: string;
  /** Empty while nothing is chosen. */
  value: SkillColor | "" | null;
  inherited?: { label: string; color: SkillColor | null; onPick: () => void };
  onChange: (color: SkillColor) => void;
}) {
  const { copy } = usePreferences();
  const name = useId();
  const swatch = (color: SkillColor | null, shown: SkillColor | null, title: string) => (
    <label
      key={color ?? "inherited"}
      className={`color-swatch ${shown ? goalClass(shown) : ""} ${color ? "" : "is-inherited"}`}
      title={title}
    >
      <input
        type="radio"
        name={name}
        value={color ?? ""}
        checked={value === color}
        onChange={() => (color ? onChange(color) : inherited?.onPick())}
      />
      <span aria-hidden="true" />
      <span className="sr-only">{title}</span>
    </label>
  );
  return (
    <fieldset className="color-picker">
      <legend>{label}</legend>
      <div className="color-swatches">
        {inherited && swatch(null, inherited.color, inherited.label)}
        {SKILL_COLORS.map((color) => swatch(color, color, copy.skillProfile.colors[color]))}
      </div>
      {hint && <small className="hint">{hint}</small>}
    </fieldset>
  );
}
