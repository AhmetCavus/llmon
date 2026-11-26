import { useState } from "react";
import { usePreferences } from "../lib/preferences";
import { PROJECT_REPOSITORY } from "../lib/project";
import { Dialog } from "./Dialog";
import { Icon } from "./Icon";

type Variant = "pill" | "linkbtn" | "icon-btn";

/**
 * The project's GitHub entry (landing header, landing footer, workspace footer). With a
 * configured repository it opens it in a new tab; until then it explains that the link is
 * forthcoming instead of pointing anywhere.
 */
export function ProjectGitHubLink({ variant = "pill" }: { variant?: Variant }) {
  const { copy } = usePreferences();
  const [open, setOpen] = useState(false);
  const label = variant !== "icon-btn";
  const content = (
    <>
      <Icon name="github" size={16} />
      {label && <span>{copy.github.label}</span>}
    </>
  );
  const common = {
    className: `${variant} llmon-github`,
    "aria-label": copy.github.name,
    title: copy.github.name,
  };
  if (PROJECT_REPOSITORY) {
    return (
      <a {...common} href={PROJECT_REPOSITORY} target="_blank" rel="noopener noreferrer">
        {content}
      </a>
    );
  }
  return (
    <>
      <button type="button" {...common} onClick={() => setOpen(true)}>
        {content}
      </button>
      {open && (
        <Dialog title={copy.github.dialogTitle} onClose={() => setOpen(false)}>
          {copy.github.dialogBody.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </Dialog>
      )}
    </>
  );
}
