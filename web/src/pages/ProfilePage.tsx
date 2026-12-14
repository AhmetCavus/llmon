import type { ProfilePage as Page } from "@llmon/shared";
import { ExperienceTab } from "./profile/ExperienceTab";
import { KnowledgeTab } from "./profile/KnowledgeTab";
import { ProjectsTab } from "./profile/ProjectsTab";
import { RolesTab } from "./profile/RolesTab";
import { SkillsTab } from "./profile/SkillsTab";

/**
 * The Profile view: the learner's skills, roles, knowledge, projects and experience, each on its own
 * page with its own address (`/profile/<page>`) and shown as tabs. Each page owns its
 * actions, empty state and dialogs.
 */
export function ProfilePage({ page }: { page: Page }) {
  if (page === "roles") {
    return <RolesTab />;
  }
  if (page === "knowledge") {
    return <KnowledgeTab />;
  }
  if (page === "projects") {
    return <ProjectsTab />;
  }
  if (page === "experience") {
    return <ExperienceTab />;
  }
  return <SkillsTab />;
}
