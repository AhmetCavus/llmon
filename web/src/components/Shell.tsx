import { useEffect, useState, type ReactNode } from "react";
import { SkillIcon } from "./learn/ConceptIcon";
import { LOCALES, filterSkills, isLocale } from "@llmon/shared";
import { useFocusStart } from "../lib/focusStart";
import { useLearning } from "../lib/learning";
import { usePreferences } from "../lib/preferences";
import {
  linkHandler,
  navigate,
  profilePath,
  viewOf,
  viewPath,
  WORKSPACE_VIEWS,
  type WorkspaceView,
} from "../lib/router";
import type { Session } from "../lib/session";
import { isPlainShortcut, SHORTCUTS_EVENT } from "../lib/shortcuts";
import { BrandMark, Wordmark } from "./BrandMark";
import { Icon } from "./Icon";
import { LlmonDock } from "./LlmonDock";
import { ProjectGitHubLink } from "./ProjectGitHubLink";
import { ShortcutsDialog } from "./ShortcutsDialog";
import { LegalLinks } from "./SiteFooter";

function ThemeButton() {
  const { copy, theme, toggleTheme } = usePreferences();
  const label = theme === "dark" ? copy.common.themeToLight : copy.common.themeToDark;
  return (
    <button
      type="button"
      className="icon-btn"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
    >
      <Icon name={theme === "dark" ? "moon" : "sun"} />
    </button>
  );
}

function LanguageSelect() {
  const { copy, locale, setLocale } = usePreferences();
  return (
    <label className="language">
      <span className="sr">{copy.common.language}</span>
      <select
        value={locale}
        onChange={(event) => isLocale(event.target.value) && setLocale(event.target.value)}
        aria-label={copy.common.language}
      >
        {Object.entries(LOCALES).map(([key, value]) => (
          <option key={key} value={key}>
            {value.languageName}
          </option>
        ))}
      </select>
    </label>
  );
}

/**
 * The signed-in workspace: navigation rail (a drawer on narrow screens), keys 1–4 for the
 * five views, F to start Focus, D for the theme and ? for the shortcut overview, as in the design kit. The
 * llmon assistant's dock sits on every page; it owns /, Space, V and Ctrl/⌘ J.
 */
export function Shell({
  session,
  path,
  children,
}: {
  session: Session;
  path: string;
  children: ReactNode;
}) {
  const { copy, locale, toggleTheme } = usePreferences();
  const { skills } = useLearning();
  const startFocus = useFocusStart();
  const goals = filterSkills(skills, "learning", locale);
  const [drawer, setDrawer] = useState(false);
  const [shortcuts, setShortcuts] = useState(false);

  useEffect(() => setDrawer(false), [path]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!isPlainShortcut(event)) {
        return;
      }
      const index = Number(event.key) - 1;
      const view = WORKSPACE_VIEWS[index];
      if (view && /^[1-9]$/.test(event.key)) {
        event.preventDefault();
        navigate(viewPath(view));
      } else if (event.key === "?") {
        event.preventDefault();
        setShortcuts(true);
      } else if (event.key.toLowerCase() === "d") {
        event.preventDefault();
        toggleTheme();
      } else if (event.key.toLowerCase() === "f") {
        event.preventDefault();
        startFocus();
      }
    };
    const openShortcuts = () => setShortcuts(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(SHORTCUTS_EVENT, openShortcuts);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(SHORTCUTS_EVENT, openShortcuts);
    };
  }, [startFocus, toggleTheme]);

  const navLink = (view: WorkspaceView, index: number) => {
    const href = viewPath(view);
    const active = viewOf(path) === view;
    return (
      <a
        key={view}
        href={href}
        onClick={linkHandler(href)}
        className={active ? "active" : undefined}
        aria-current={active ? "page" : undefined}
      >
        <Icon name={view} />
        {copy.nav[view]}
        <small className="kbd-key">{index + 1}</small>
      </a>
    );
  };

  return (
    <div className={`app ${drawer ? "drawer" : ""}`}>
      <a className="skip" href="#main">
        {copy.common.skipToContent}
      </a>
      <aside className="rail">
        <Wordmark href="/dashboard" onClick={linkHandler("/dashboard")} />
        <nav aria-label={copy.nav.label}>{WORKSPACE_VIEWS.map(navLink)}</nav>
        <button type="button" className="btn secondary rail-focus" onClick={() => startFocus()}>
          <Icon name="focus" size={16} />
          {copy.focus.starting.title}
          <small className="kbd-key">F</small>
        </button>
        <div className="learnlinks">
          <h3 id="rail-goals">{copy.nav.goalsTitle}</h3>
          <ul className="rail-goals" aria-labelledby="rail-goals">
            {goals.map((skill) => {
              const href = profilePath("skills", { skill: skill.id });
              return (
                <li key={skill.id}>
                  <a className="project-link" href={href} onClick={linkHandler(href)}>
                    <SkillIcon id={skill.id} color={skill.color} />
                    <span>{skill.name}</span>
                  </a>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => startFocus(skill.id)}
                    aria-label={copy.focus.title(skill.name)}
                    title={copy.focus.title(skill.name)}
                  >
                    <Icon name="focus" size={15} />
                  </button>
                </li>
              );
            })}
          </ul>
          <a
            className="btn"
            href={profilePath("skills", { add: "skill" })}
            onClick={linkHandler(profilePath("skills", { add: "skill" }))}
          >
            <Icon name="plus" size={14} />
            {copy.nav.addSkill}
          </a>
        </div>
        <div className="rail-foot">
          <a
            className={`project-link ${path === "/account" ? "active" : ""}`}
            href="/account"
            onClick={linkHandler("/account")}
            aria-current={path === "/account" ? "page" : undefined}
          >
            <Icon name="user" size={16} />
            <span>{session.name || copy.nav.account}</span>
          </a>
          <div className="tools">
            <ThemeButton />
            <button
              type="button"
              className="icon-btn"
              onClick={() => setShortcuts(true)}
              title={copy.common.shortcuts}
              aria-label={copy.common.shortcuts}
            >
              <Icon name="keyboard" />
            </button>
            <ProjectGitHubLink variant="icon-btn" />
            <LanguageSelect />
          </div>
          <LegalLinks />
        </div>
      </aside>
      {drawer && (
        <button
          type="button"
          className="overlay-drawer"
          onClick={() => setDrawer(false)}
          aria-label={copy.nav.closeMenu}
        />
      )}
      <div>
        <div className="mobilebar">
          <button
            type="button"
            className="icon-btn"
            onClick={() => setDrawer(!drawer)}
            aria-label={drawer ? copy.nav.closeMenu : copy.nav.openMenu}
            aria-expanded={drawer}
          >
            <Icon name="menu" />
          </button>
          <Wordmark href="/dashboard" onClick={linkHandler("/dashboard")} />
          <button
            type="button"
            className="icon-btn mobile-focus"
            onClick={() => startFocus()}
            aria-label={copy.focus.starting.title}
            title={copy.focus.starting.title}
          >
            <Icon name="focus" />
          </button>
          <ThemeButton />
        </div>
        <main className="appbody" id="main" tabIndex={-1}>
          {children}
        </main>
      </div>
      <LlmonDock />
      {shortcuts && <ShortcutsDialog onClose={() => setShortcuts(false)} />}
    </div>
  );
}
