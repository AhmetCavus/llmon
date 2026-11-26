import { projectRepositoryUrl } from "@llmon/shared";

/** The public project repository, configured once at build time (VITE_PROJECT_GITHUB_URL). */
export const PROJECT_REPOSITORY = projectRepositoryUrl(import.meta.env.VITE_PROJECT_GITHUB_URL);
