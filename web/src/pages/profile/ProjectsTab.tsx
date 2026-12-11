import { useState } from "react";
import { Icon } from "../../components/Icon";
import { BriefDialog } from "../../components/learn/BriefDialog";
import { BriefList } from "../../components/learn/BriefList";
import { usePreferences } from "../../lib/preferences";
import { ProfileHead } from "./ProfileHead";

/** The Projects page: project briefs with their review progress; each opens its review. */
export function ProjectsTab() {
  const { copy } = usePreferences();
  const [adding, setAdding] = useState(false);
  return (
    <>
      <ProfileHead
        page="projects"
        actions={
          <button type="button" className="btn primary" onClick={() => setAdding(true)}>
            <Icon name="plus" size={15} /> {copy.briefs.add}
          </button>
        }
      />
      <BriefList />
      {adding && <BriefDialog brief={null} onClose={() => setAdding(false)} />}
    </>
  );
}
