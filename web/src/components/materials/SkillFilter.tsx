import type { MaterialsPageName } from "@llmon/shared";
import { useLearning } from "../../lib/learning";
import { usePreferences } from "../../lib/preferences";
import { materialsPath, navigate } from "../../lib/router";
import { FilterGroup } from "../FilterGroup";
import { GoalDot } from "../learn/GoalTag";

/** The skills that occur in a page's items, plus the chosen one, as a filter in the address. */
export function SkillFilter({
  page,
  items,
  chosen,
}: {
  page: MaterialsPageName;
  items: readonly { skillId: string | null }[];
  chosen: string | undefined;
}) {
  const { copy } = usePreferences();
  const { skills } = useLearning();
  const used = skills.filter(
    ({ id }) => id === chosen || items.some(({ skillId }) => skillId === id),
  );
  if (used.length === 0) {
    return null;
  }
  return (
    <section className="surface material-filters" aria-label={copy.materials.filters}>
      <FilterGroup
        label={copy.materials.skill}
        entries={used.map(({ id, name, color }) => ({ id, name, icon: <GoalDot color={color} /> }))}
        chosen={chosen}
        onPick={(skillId) =>
          navigate(materialsPath(skillId ? { skillId } : {}, page), { replace: true })
        }
      />
    </section>
  );
}
