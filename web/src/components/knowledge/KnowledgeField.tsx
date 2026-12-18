import { KNOWLEDGE_KINDS, KNOWLEDGE_LIMITS, type KnowledgeKind } from "@llmon/shared";
import type { ReactNode } from "react";
import type { KnowledgeLinkRows } from "../../lib/knowledgeLinks";
import { usePreferences } from "../../lib/preferences";
import { Icon } from "../Icon";
import { KnowledgeIcon } from "../learn/ConceptIcon";

/**
 * The knowledge of a skill or role in its dialog: a chip per item and a field to add one with
 * its type. While typing, the learner's own items that start the same way are offered.
 */
export function KnowledgeField({
  links,
  hint,
  children,
}: {
  links: KnowledgeLinkRows;
  hint: string;
  /** More about this knowledge, such as suggestions. */
  children?: ReactNode;
}) {
  const { copy } = usePreferences();
  const text = copy.knowledge.field;
  if (!links.isReady) {
    return (
      <fieldset className="checklist knowledge-field">
        <legend>{text.title}</legend>
        <p className="hint">{text.notLoaded}</p>
      </fieldset>
    );
  }
  return (
    <fieldset className="checklist knowledge-field">
      <legend>{text.title}</legend>
      <p className="hint">{hint}</p>
      {links.rows.length === 0 ? (
        <p className="meta">{text.none}</p>
      ) : (
        <ul className="knowledge-chips">
          {links.rows.map((row) => (
            <li className="tag-chip" key={row.id ?? row.name}>
              <KnowledgeIcon state={row.state} size={14} />
              {row.name}
              <small>{copy.knowledge.kinds[row.kind]}</small>
              <button
                type="button"
                onClick={() => links.remove(row)}
                aria-label={text.remove(row.name)}
                title={text.remove(row.name)}
              >
                <Icon name="close" size={12} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="knowledge-add">
        <label>
          {text.name}
          <input
            value={links.typed}
            maxLength={KNOWLEDGE_LIMITS.name}
            placeholder={text.namePlaceholder}
            onChange={(event) => links.setTyped(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                links.addTyped();
              }
            }}
          />
        </label>
        <label>
          {text.kind}
          <select
            value={links.kind}
            onChange={(event) => links.setKind(event.target.value as KnowledgeKind)}
          >
            {KNOWLEDGE_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {copy.knowledge.kinds[kind]}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="chip edu-small"
          disabled={!links.typed.trim()}
          onClick={links.addTyped}
        >
          <Icon name="plus" size={13} /> {text.add}
        </button>
      </div>
      {links.suggestions.length > 0 && (
        <div className="chip-row" role="group" aria-label={text.yours}>
          {links.suggestions.map((item) => (
            <button
              type="button"
              key={item.id}
              className="chip edu-small"
              onClick={() => {
                links.add(item.name, item.kind);
                links.setTyped("");
              }}
            >
              <KnowledgeIcon state={item.state} size={14} />
              {item.name}
            </button>
          ))}
        </div>
      )}
      {children}
    </fieldset>
  );
}
