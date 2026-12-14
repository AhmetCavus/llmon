/**
 * Addresses of the Profile view. Its five pages sit side by side under `/profile/<page>`;
 * a project brief's review lives under its page. Addresses of the former Skills view and a
 * bare `/profile` lead to their place through `legacyPath`.
 */

/** The Profile pages, in the order of their tabs. */
export const PROFILE_PAGES = ["skills", "roles", "knowledge", "projects", "experience"] as const;
export type ProfilePage = (typeof PROFILE_PAGES)[number];

/** A project brief's review, `/profile/projects/<id>`. */
export const PROJECT_PATH = /^\/profile\/projects\/([a-f0-9]{24})$/;

const OLD_BRIEF_PATH = /^\/skills\/briefs\/([a-f0-9]{24})$/;

/** The address of a Profile page, with an optional query. */
export function profilePath(
  page: ProfilePage,
  query?: Record<string, string> | URLSearchParams,
): string {
  const search = query ? new URLSearchParams(query).toString() : "";
  return `/profile/${page}${search ? `?${search}` : ""}`;
}

/** The address of a project brief's review, with an optional query. */
export function projectPath(id: string, query?: Record<string, string>): string {
  const search = query ? new URLSearchParams(query).toString() : "";
  return `/profile/projects/${id}${search ? `?${search}` : ""}`;
}

/** The Profile page an address belongs to; a project's review belongs to Projects. */
export function profilePageOf(path: string): ProfilePage | null {
  if (PROJECT_PATH.test(path)) {
    return "projects";
  }
  return PROFILE_PAGES.find((page) => path === `/profile/${page}`) ?? null;
}

/**
 * Where an old or incomplete address leads now, with its query kept (`search` with or
 * without its `?`); `null` for an address that needs no redirect.
 */
export function legacyPath(path: string, search = ""): string | null {
  const query = search.startsWith("?") ? search.slice(1) : search;
  const withQuery = (target: string) => (query ? `${target}?${query}` : target);
  const isSkillsView = path === "/skills" || path === "/skills/";
  const isBareProfile = path === "/profile" || path === "/profile/";
  if (isSkillsView || isBareProfile) {
    return withQuery("/profile/skills");
  }
  const brief = OLD_BRIEF_PATH.exec(path);
  return brief ? withQuery(`/profile/projects/${brief[1]}`) : null;
}

/** An address as it is now: the redirect target of an old one, or the address itself. */
export function currentPath(address: string): string {
  const at = address.indexOf("?");
  const path = at === -1 ? address : address.slice(0, at);
  const search = at === -1 ? "" : address.slice(at);
  return legacyPath(path, search) ?? address;
}
