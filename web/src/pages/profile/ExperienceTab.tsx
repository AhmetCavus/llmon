import { useState } from "react";
import { Icon } from "../../components/Icon";
import { CvImportDialog } from "../../components/learn/CvImportDialog";
import { ExperienceDialog } from "../../components/learn/ExperienceDialog";
import { experienceTitle, period } from "../../components/learn/parts";
import { useLearning } from "../../lib/learning";
import { usePreferences } from "../../lib/preferences";
import { ProfileHead } from "./ProfileHead";

type Open = { kind: "experience"; id: string | null } | { kind: "import" } | null;

/** The Experience page: experience entries by hand or from a CV, the evidence for skills. */
export function ExperienceTab() {
  const { copy } = usePreferences();
  const { experience } = useLearning();
  const text = copy.experience;
  const [open, setOpen] = useState<Open>(null);
  const close = () => setOpen(null);
  const openEntry =
    open?.kind === "experience" && open.id
      ? experience.find((entry) => entry.id === open.id)
      : null;
  const isEntryShown = open?.kind === "experience" && (open.id === null || Boolean(openEntry));

  return (
    <>
      <ProfileHead
        page="experience"
        actions={
          <>
            <button type="button" className="btn" onClick={() => setOpen({ kind: "import" })}>
              {copy.views.profile.importCv}
            </button>
            <button
              type="button"
              className="btn primary"
              onClick={() => setOpen({ kind: "experience", id: null })}
            >
              <Icon name="plus" size={15} /> {text.add}
            </button>
          </>
        }
      />
      <section className="surface" aria-labelledby="experience-list">
        <div className="part">
          <h2 id="experience-list">{text.title}</h2>
          <span className="meta">{text.count(experience.length)}</span>
        </div>
        {experience.length === 0 ? (
          <p className="empty">{text.empty}</p>
        ) : (
          experience.map((entry) => (
            <div className="row" key={entry.id}>
              <div>
                <button
                  type="button"
                  className="tabletitle"
                  onClick={() => setOpen({ kind: "experience", id: entry.id })}
                >
                  {experienceTitle(entry)}
                </button>
                <small>
                  {[period(copy, entry), entry.skills.join(", ")].filter(Boolean).join(" · ")}
                </small>
              </div>
              <span className="tag">{text.source[entry.source]}</span>
            </div>
          ))
        )}
      </section>
      {isEntryShown && <ExperienceDialog entry={openEntry ?? null} onClose={close} />}
      {open?.kind === "import" && (
        <CvImportDialog
          onClose={close}
          onManual={() => setOpen({ kind: "experience", id: null })}
        />
      )}
    </>
  );
}
