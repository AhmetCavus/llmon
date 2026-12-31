import type { MaterialFilters } from "./materials.js";

/**
 * Addresses of Focus and the Materials view. Focus on a session is a layer over the Education
 * Plan, so its address sits under `/education`; a free focus belongs to a skill.
 */

/** One session in Focus, `/education/focus/<sessionId>`. */
export const FOCUS_PATH = /^\/education\/focus\/([a-f0-9]{24})$/;

/** The address of a session in Focus. */
export function focusPath(sessionId: string): string {
  return `/education/focus/${sessionId}`;
}

/** The session an address opens in Focus, or `null`. */
export function focusSessionOf(path: string): string | null {
  return FOCUS_PATH.exec(path)?.[1] ?? null;
}

/** A free focus on one skill, `/focus/<skillId>`. */
export const FREE_FOCUS_PATH = /^\/focus\/([a-f0-9]{24})$/;

export function freeFocusPath(skillId: string): string {
  return `/focus/${skillId}`;
}

/** The skill an address opens in a free focus, or `null`. */
export function freeFocusSkillOf(path: string): string | null {
  return FREE_FOCUS_PATH.exec(path)?.[1] ?? null;
}

/** The pages of the Materials view; the first one has no name in the address. */
export const MATERIALS_PAGES = ["notes", "cards", "questions"] as const;
export type MaterialsPageName = (typeof MATERIALS_PAGES)[number];

/** The address of a Materials page with its filters (`?page=cards&skill=&role=&tag=`). */
export function materialsPath(
  filters: MaterialFilters = {},
  page: MaterialsPageName = "notes",
): string {
  const query = new URLSearchParams();
  if (page !== "notes") {
    query.set("page", page);
  }
  if (filters.skillId) {
    query.set("skill", filters.skillId);
  }
  if (filters.roleId) {
    query.set("role", filters.roleId);
  }
  if (filters.tag) {
    query.set("tag", filters.tag);
  }
  const search = query.toString();
  return `/materials${search ? `?${search}` : ""}`;
}

/** The page in a Materials address's query. */
export function materialsPageOf(query: URLSearchParams): MaterialsPageName {
  return MATERIALS_PAGES.find((page) => page === query.get("page")) ?? "notes";
}

/** The filters in a Materials address's query. */
export function materialsFiltersOf(search: string | URLSearchParams): MaterialFilters {
  const query = typeof search === "string" ? new URLSearchParams(search) : search;
  const filters: MaterialFilters = {};
  const skillId = query.get("skill");
  const roleId = query.get("role");
  const tag = query.get("tag");
  if (skillId) {
    filters.skillId = skillId;
  }
  if (roleId) {
    filters.roleId = roleId;
  }
  if (tag) {
    filters.tag = tag;
  }
  return filters;
}
