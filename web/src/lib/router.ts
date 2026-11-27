import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { prefersReducedMotion } from "./motion";

const NAVIGATION_EVENT = "llmon:navigate";

type TransitionDocument = Document & { startViewTransition?: (update: () => void) => unknown };

/**
 * Client-side navigation. Pushes animate with the View Transitions API where available, so
 * a goal's apple travels from its card into the goal page. Redirects (`replace`) run inside
 * React effects, where a synchronous flush is not allowed, so they switch instantly.
 */
export function navigate(path: string, options: { replace?: boolean } = {}): void {
  if (path === `${location.pathname}${location.search}`) {
    return;
  }
  const apply = () => {
    if (options.replace) {
      history.replaceState(null, "", path);
    } else {
      history.pushState(null, "", path);
    }
    window.dispatchEvent(new Event(NAVIGATION_EVENT));
    window.scrollTo({ top: 0 });
  };
  const view = document as TransitionDocument;
  if (!options.replace && view.startViewTransition && !prefersReducedMotion()) {
    view.startViewTransition(() => flushSync(apply));
  } else {
    apply();
  }
}

export type Route = { path: string; segments: string[]; query: URLSearchParams };

function currentRoute(): Route {
  return {
    path: location.pathname,
    segments: location.pathname.split("/").filter(Boolean),
    query: new URLSearchParams(location.search),
  };
}

export function useRoute(): Route {
  const [route, setRoute] = useState(currentRoute);
  useEffect(() => {
    const update = () => setRoute(currentRoute());
    window.addEventListener("popstate", update);
    window.addEventListener(NAVIGATION_EVENT, update);
    return () => {
      window.removeEventListener("popstate", update);
      window.removeEventListener(NAVIGATION_EVENT, update);
    };
  }, []);
  return route;
}

/** Same-page links that keep client-side navigation and still open in new tabs. */
export function linkHandler(path: string) {
  return (event: {
    preventDefault: () => void;
    metaKey: boolean;
    ctrlKey: boolean;
    button?: number;
  }) => {
    if (event.metaKey || event.ctrlKey || (event.button ?? 0) !== 0) {
      return;
    }
    event.preventDefault();
    navigate(path);
  };
}

/** The workspace views, in the order of the rail and the keys 1–4. */
export const WORKSPACE_VIEWS = ["dashboard", "skills", "education", "progress"] as const;
export type WorkspaceView = (typeof WORKSPACE_VIEWS)[number];
export const HOME = "/dashboard";
const SIGNED_IN_PATHS = [...WORKSPACE_VIEWS.map((view) => `/${view}`), "/account"];

/** A brief's review page, `/skills/briefs/<id>`. */
export const BRIEF_PATH = /^\/skills\/briefs\/([a-f0-9]{24})$/;

export function isSignedInPath(path: string): boolean {
  return SIGNED_IN_PATHS.includes(path) || BRIEF_PATH.test(path);
}

/** The workspace view a path belongs to, for the rail's active link. */
export function viewOf(path: string): WorkspaceView | null {
  return (
    WORKSPACE_VIEWS.find((view) => path === `/${view}` || path.startsWith(`/${view}/`)) ?? null
  );
}

/** Where to go after signing in: the workspace page that asked for it, or the Dashboard. */
export function afterSignIn(): string {
  const next = new URLSearchParams(location.search).get("next") ?? "";
  return isSignedInPath(next) ? next : HOME;
}

/** The sign-in address that brings the person back to `path` afterwards. */
export function signInFor(path: string): string {
  return isSignedInPath(path) && path !== HOME
    ? `/login?${new URLSearchParams({ next: path })}`
    : "/login";
}
