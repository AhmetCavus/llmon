/** One of a few options, shown as chips before a practice starts. */
export function ChoiceChips<T extends string>({
  label,
  options,
  chosen,
  onPick,
}: {
  label: string;
  options: readonly { id: T; name: string; disabled?: boolean }[];
  chosen: T | undefined;
  onPick: (id: T) => void;
}) {
  return (
    <div className="practice-choice" role="group" aria-label={label}>
      <span className="field-name">{label}</span>
      <div className="chip-row">
        {options.map((option) => (
          <button
            type="button"
            key={option.id}
            className="chip"
            aria-pressed={chosen === option.id}
            disabled={option.disabled}
            onClick={() => onPick(option.id)}
          >
            {option.name}
          </button>
        ))}
      </div>
    </div>
  );
}
