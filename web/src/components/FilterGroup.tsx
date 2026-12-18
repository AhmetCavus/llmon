import type { ReactNode } from "react";

/** One row of filter chips that can be switched on and off; nothing without entries. */
export function FilterGroup<T extends string>({
  label,
  entries,
  chosen,
  onPick,
}: {
  label: string;
  entries: readonly { id: T; name: string; icon?: ReactNode }[];
  chosen: T | undefined;
  onPick: (id: T | undefined) => void;
}) {
  if (entries.length === 0) {
    return null;
  }
  return (
    <div className="material-filter" role="group" aria-label={label}>
      <span className="meta">{label}</span>
      {entries.map((entry) => (
        <button
          type="button"
          key={entry.id}
          className="chip edu-small"
          aria-pressed={chosen === entry.id}
          onClick={() => onPick(chosen === entry.id ? undefined : entry.id)}
        >
          {entry.icon}
          {entry.name}
        </button>
      ))}
    </div>
  );
}
