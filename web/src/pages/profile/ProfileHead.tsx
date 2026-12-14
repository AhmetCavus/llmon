import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { PROFILE_PAGES, skillStatusCounts, type ProfilePage } from "@llmon/shared";
import { useLearning } from "../../lib/learning";
import { usePreferences } from "../../lib/preferences";
import { linkHandler, profilePath } from "../../lib/router";

/**
 * The head of every Profile page: the view's title, the open page's lead and its actions, and
 * the tabs. Each tab is a link to its page's address, so Back, bookmarks and opening a tab in
 * a new browser tab work; the arrow keys move between the tabs.
 */
export function ProfileHead({ page, actions }: { page: ProfilePage; actions: ReactNode }) {
  const { copy } = usePreferences();
  const { skills, roles, knowledge, briefs, experience } = useLearning();
  const text = copy.views.profile;
  const tabs = useRef<HTMLElement>(null);
  const counts: Record<ProfilePage, number> = {
    skills: skills.length,
    roles: roles.length,
    knowledge: knowledge.length,
    projects: briefs.length,
    experience: experience.length,
  };
  const toReview = skillStatusCounts(skills).needs_review;

  // Five tabs do not fit a phone: bring the current one into view without moving the page.
  useEffect(() => {
    const bar = tabs.current;
    const current = bar?.querySelector<HTMLElement>(".is-current");
    if (bar && current) {
      bar.scrollLeft = current.offsetLeft - bar.offsetLeft - 24;
    }
  }, [page]);

  /** Left and right (Home and End) move the focus along the tabs. */
  function moveFocus(event: KeyboardEvent) {
    const links = [...(tabs.current?.querySelectorAll("a") ?? [])];
    const at = links.indexOf(document.activeElement as HTMLAnchorElement);
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    const isJump = event.key === "Home" || event.key === "End";
    if (at === -1 || (!step && !isJump)) {
      return;
    }
    event.preventDefault();
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? links.length - 1
          : (at + (step ?? 0) + links.length) % links.length;
    links[next]?.focus();
  }

  return (
    <>
      <div className="work-head">
        <div>
          <h1>{text.title}</h1>
          <p>{text.leads[page]}</p>
        </div>
        <div className="actionsrow">{actions}</div>
      </div>
      <nav className="profile-tabs" aria-label={text.tabsLabel} ref={tabs} onKeyDown={moveFocus}>
        {PROFILE_PAGES.map((entry) => {
          const href = profilePath(entry);
          const isCurrent = entry === page;
          const showsReview = entry === "skills" && toReview > 0;
          return (
            <a
              key={entry}
              href={href}
              onClick={linkHandler(href)}
              aria-current={isCurrent ? "page" : undefined}
              className={isCurrent ? "is-current" : undefined}
            >
              {text.tabs[entry]}
              <span className="profile-tab-count">{counts[entry]}</span>
              {showsReview && <span className="edu-tag review">{text.toReview(toReview)}</span>}
            </a>
          );
        })}
      </nav>
    </>
  );
}
