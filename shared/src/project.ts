/**
 * The public project repository link. It is configured once (VITE_PROJECT_GITHUB_URL) and
 * accepted only as an https URL; anything else counts as "not configured yet".
 */
export function projectRepositoryUrl(value: string | undefined | null): string | null {
  const trimmed = value?.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const url = new URL(trimmed);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}
