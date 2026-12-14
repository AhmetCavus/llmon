import {
  knowledgeKey,
  KNOWLEDGE_LIMITS,
  type KnowledgeItem,
  type KnowledgeKind,
  type KnowledgeState,
} from "@llmon/shared";
import { useState } from "react";
import { useLearning } from "./learning";

/** An item in a skill's or role's dialog; one without an id is added on save. */
export type LinkRow = {
  id: string | null;
  name: string;
  kind: KnowledgeKind;
  state: KnowledgeState;
};

const rowOf = ({ id, name, kind, state }: KnowledgeItem): LinkRow => ({ id, name, kind, state });

/**
 * The knowledge linked to one skill or role, as its dialog edits it. Nothing is sent until
 * `save`, which runs after the skill or role is stored; a name still in the field counts, so
 * typing it and saving is enough. When saving fails, everything stays for the next try.
 */
export function useKnowledgeLinks(owner: "skill" | "role", ownerId: string | null) {
  const { session, knowledge, knowledgeLoaded } = useLearning();
  const field = owner === "skill" ? "skillIds" : "roleIds";
  const [rows, setRows] = useState<LinkRow[]>(() =>
    ownerId ? knowledge.filter((item) => item[field].includes(ownerId)).map(rowOf) : [],
  );
  // Without the stored links, saving would remove them; the field then only says so.
  const [isReady] = useState(knowledgeLoaded);
  const [typed, setTyped] = useState("");
  const [kind, setKind] = useState<KnowledgeKind>("technology");
  const [changed, setChanged] = useState(false);

  const has = (list: readonly LinkRow[], name: string) =>
    list.some((row) => knowledgeKey(row.name) === knowledgeKey(name));

  /** The rows with one more; a name the learner already keeps is that item. */
  function withName(list: LinkRow[], name: string, as: KnowledgeKind): LinkRow[] {
    const tidy = name.replace(/\s+/g, " ").trim().slice(0, KNOWLEDGE_LIMITS.name);
    if (!knowledgeKey(tidy) || has(list, tidy)) {
      return list;
    }
    const existing = knowledge.find((item) => item.key === knowledgeKey(tidy));
    return [
      ...list,
      existing ? rowOf(existing) : { id: null, name: tidy, kind: as, state: "to_learn" },
    ];
  }

  const add = (name: string, as: KnowledgeKind) => {
    setRows((current) => withName(current, name, as));
    setChanged(true);
  };
  const addTyped = () => {
    add(typed, kind);
    setTyped("");
  };
  const remove = (row: LinkRow) => {
    setRows((current) => current.filter((entry) => entry !== row));
    setChanged(true);
  };

  /** The learner's items that start like the typed name and are not chosen yet. */
  const key = knowledgeKey(typed);
  const suggestions = key
    ? knowledge.filter((item) => item.key.startsWith(key) && !has(rows, item.name)).slice(0, 6)
    : [];

  /** Stores the links of a stored skill or role; throws when that fails. */
  async function save(id: string): Promise<void> {
    if (!changed && !typed.trim()) {
      return;
    }
    const wanted = withName(rows, typed, kind);
    setRows(wanted);
    setTyped("");
    setChanged(true);
    const stored = await session.api.linkKnowledge({
      ...(owner === "skill" ? { skillId: id } : { roleId: id }),
      itemIds: wanted.flatMap((row) => row.id ?? []),
      create: wanted.filter((row) => !row.id).map(({ name, kind: as }) => ({ name, kind: as })),
    });
    setRows(stored.map(rowOf));
    setChanged(false);
  }

  return {
    isReady,
    rows,
    typed,
    setTyped,
    kind,
    setKind,
    add,
    addTyped,
    remove,
    suggestions,
    save,
  };
}

export type KnowledgeLinkRows = ReturnType<typeof useKnowledgeLinks>;
