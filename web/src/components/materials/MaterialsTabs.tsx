import { MATERIALS_PAGES, type MaterialsPageName } from "@llmon/shared";
import { usePreferences } from "../../lib/preferences";
import { materialsPath, navigate } from "../../lib/router";

/** The two pages of Materials, each with its own address. */
export function MaterialsTabs({ current }: { current: MaterialsPageName }) {
  const { copy } = usePreferences();
  const text = copy.materials;
  return (
    <div className="tabs edu-tabs" role="group" aria-label={text.pagesLabel}>
      {MATERIALS_PAGES.map((page) => (
        <button
          type="button"
          key={page}
          className={`chip ${current === page ? "on" : ""}`}
          aria-pressed={current === page}
          onClick={() => navigate(materialsPath({}, page))}
        >
          {text.pageNames[page]}
        </button>
      ))}
    </div>
  );
}
