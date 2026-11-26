import { useState } from "react";
import {
  ASSMA_URL,
  ELLMA_URL,
  LEGAL_PAGES,
  legalPath,
  YAPPAI_URL,
  type LegalPageName,
} from "../lib/legal";
import { usePreferences } from "../lib/preferences";
import { linkHandler } from "../lib/router";
import { ProjectGitHubLink } from "./ProjectGitHubLink";
import { StorageDialog } from "./StorageDialog";

/** Data privacy, terms, cookie settings and imprint: on every public page and in the rail. */
export function LegalLinks() {
  const { copy } = usePreferences();
  const text = copy.legal.footer;
  const [settings, setSettings] = useState(false);
  const [privacy, terms, imprint] = LEGAL_PAGES;
  const link = (page: LegalPageName) => (
    <a href={legalPath(page)} onClick={linkHandler(legalPath(page))}>
      {text[page]}
    </a>
  );
  return (
    // Not a <nav> element: inside the rail that would inherit the main navigation styles.
    <div className="site-links" role="navigation" aria-label={text.label}>
      {link(privacy)}
      {link(terms)}
      <button type="button" className="linkbtn" onClick={() => setSettings(true)}>
        {text.cookies}
      </button>
      {link(imprint)}
      {settings && <StorageDialog onClose={() => setSettings(false)} />}
    </div>
  );
}

/** The full footer of the landing, sign-in and legal pages, as in the design kit. */
export function SiteFooter() {
  const { copy } = usePreferences();
  return (
    <footer className="foot">
      <p>
        <strong>llmon</strong> · {copy.landing.footerTagline}
      </p>
      <div className="footnav">
        <ProjectGitHubLink variant="linkbtn" />
        <span>{copy.landing.foundation}</span>
        <a href={ELLMA_URL} target="_blank" rel="noopener" title={copy.landing.ellmaHint}>
          ellma
        </a>
        <a href={ASSMA_URL} target="_blank" rel="noopener" title={copy.landing.assmaHint}>
          assma
        </a>
        <a href={YAPPAI_URL} target="_blank" rel="noopener">
          {copy.legal.footer.poweredBy} <strong>yappai</strong>
        </a>
      </div>
      <LegalLinks />
    </footer>
  );
}
