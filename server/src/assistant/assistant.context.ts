import {
  filterSkills,
  isPlausibleToday,
  scheduledMinutes,
  sessionState,
  sortSessions,
  weekOf,
  type AssistantRequest,
  type Brief,
  type Experience,
  type Resource,
  type Session,
  type Skill,
} from "@llmon/shared";
import * as briefs from "../briefs/briefs.repository.js";
import * as experience from "../experience/experience.repository.js";
import type { Account } from "../platform/access.js";
import * as resources from "../resources/resources.repository.js";
import { weekSessions } from "../sessions/sessions.service.js";
import * as skills from "../skills/skills.repository.js";

/** What the model sees of the learner's data. Only what the open page needs, kept short. */
export type AssistantContext = {
  /** Sections of private data, each later fenced as data. */
  sections: { tag: string; text: string }[];
  /** One sentence about the page on screen. */
  page: string;
  /** The learner's skills, so actions can name them and code can check the names. */
  skills: Skill[];
  /** This week's sessions, so an action can only complete one of them. */
  sessions: Session[];
};

const clip = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;

const PAGE_LINES: Record<AssistantRequest["view"]["page"], string> = {
  dashboard: "The dashboard: this week's planned learning, the next session and skills to review.",
  skills:
    "Skills: the learner's skill profile with levels and learning status, project briefs and experience.",
  brief:
    "One project brief's review: its requirements, how they compare with the learner's experience, and the learner's decisions.",
  education:
    "The Education Plan: this week's learning sessions, their priorities and kept resources.",
  progress: "Progress: what the learner completed this week.",
  account: "The account settings: name, password, two-factor sign-in and deleting the account.",
};

function strategyLine(strategy: NonNullable<Skill["strategy"]>): string {
  return [
    strategy.kind,
    strategy.certification && `"${clip(strategy.certification, 120)}"`,
    strategy.description && clip(strategy.description, 160),
    strategy.targetDate && `by ${strategy.targetDate}`,
  ]
    .filter(Boolean)
    .join(", ");
}

/** The preview the plan builder shows; it exists only in the browser until it is added. */
function planLines(plan: NonNullable<AssistantRequest["context"]["plan"]>): string {
  return [
    `Goal: ${plan.goal}`,
    plan.strategy ? `Strategic goal: ${strategyLine(plan.strategy)}` : "No strategic goal.",
    plan.weekGoal ? `Week goal: ${plan.weekGoal}` : "",
    ...plan.sessions.map(
      (session, index) =>
        `${index + 1}. ${session.title} (${session.minutes} min)${session.deliverable ? ` → ${session.deliverable}` : ""}`,
    ),
  ]
    .filter(Boolean)
    .join("\n");
}

function skillLines(list: Skill[], detailed: boolean): string {
  if (list.length === 0) {
    return "No skills yet.";
  }
  return filterSkills(list, "all")
    .slice(0, detailed ? 60 : 30)
    .map((skill) =>
      [
        `- ${skill.name} · ${skill.status} · level ${skill.level}, target ${skill.target}`,
        detailed && skill.outcome && ` · goal: ${clip(skill.outcome, 160)}`,
        skill.strategy && ` · strategic goal: ${strategyLine(skill.strategy)}`,
      ]
        .filter(Boolean)
        .join(""),
    )
    .join("\n");
}

function weekLines(week: string[], list: Session[], skillList: Skill[], today: string): string {
  const name = (id: string) => skillList.find((skill) => skill.id === id)?.name ?? "removed goal";
  const lines = sortSessions(list).map((session) => {
    const state = sessionState(session, today);
    return `- id ${session.id} · ${session.date} ${session.start} · ${session.minutes} min · ${session.title} (goal: ${name(session.skillId)}) · priority ${session.priority} · ${session.done ? "done" : state}`;
  });
  return [
    `Week from ${week[0]} to ${week[6]}; today is ${today}.`,
    `Planned: ${list.length} sessions, ${scheduledMinutes(list)} minutes; done: ${list.filter((session) => session.done).length}.`,
    ...lines,
  ].join("\n");
}

function briefListLines(list: Brief[]): string {
  if (list.length === 0) {
    return "No project briefs yet.";
  }
  return list
    .slice(0, 15)
    .map((brief) => {
      const requirements = brief.extraction?.requirements ?? [];
      const decided = requirements.filter((entry) => brief.decisions[entry.id]).length;
      return `- ${brief.title} · ${requirements.length} requirements, ${decided} decided`;
    })
    .join("\n");
}

function briefLines(brief: Brief): string {
  const requirements = brief.extraction?.requirements ?? [];
  if (requirements.length === 0) {
    return `Title: ${brief.title}\nNot analysed yet.`;
  }
  return [
    `Title: ${brief.title}`,
    ...requirements.slice(0, 40).map((requirement) => {
      const result = brief.matching?.results[requirement.id];
      const decision = brief.decisions[requirement.id];
      return [
        `- ${requirement.skill}${requirement.mandatory ? " (mandatory)" : ""}: ${clip(requirement.text, 160)}`,
        ` · comparison: ${result?.state ?? "not compared"}`,
        result?.note && ` (${clip(result.note, 160)})`,
        ` · decision: ${decision?.kind ?? "open"}`,
      ]
        .filter(Boolean)
        .join("");
    }),
  ].join("\n");
}

function experienceLines(list: Experience[]): string {
  if (list.length === 0) {
    return "No experience entries yet.";
  }
  return list
    .slice(0, 12)
    .map(
      (entry) =>
        `- ${[entry.organization, entry.role].filter(Boolean).join(" · ")}${entry.skills.length > 0 ? ` · skills: ${entry.skills.slice(0, 10).join(", ")}` : ""}`,
    )
    .join("\n");
}

function resourceLines(list: Resource[], skillList: Skill[]): string {
  if (list.length === 0) {
    return "No resources kept yet.";
  }
  const name = (id: string) => skillList.find((skill) => skill.id === id)?.name ?? "";
  return list
    .slice(0, 20)
    .map(
      (entry) => `- ${entry.title} (${entry.provider}, ${entry.kind}) for ${name(entry.skillId)}`,
    )
    .join("\n");
}

/** Reads what the open page is about; everything is scoped to the signed-in learner. */
export async function buildContext(
  account: Account,
  request: AssistantRequest,
): Promise<AssistantContext> {
  const { view, context } = request;
  const list = await skills.list(account.id);
  const sections: AssistantContext["sections"] = [
    { tag: "skills", text: skillLines(list, view.page === "skills" || view.page === "brief") },
  ];

  // The week needs the learner's own date; a date far from the server's is ignored.
  let sessions: Session[] = [];
  const today = context.today;
  if (today && isPlausibleToday(today, new Date())) {
    const week = weekOf(today);
    sessions = await weekSessions(account.id, week);
    if (["dashboard", "education", "progress"].includes(view.page)) {
      sections.push({ tag: "week", text: weekLines(week, sessions, list, today) });
    }
  }

  if (view.page === "brief" && view.briefId) {
    const brief = await briefs.find(account.id, view.briefId);
    if (brief) {
      // Requirements come from a third party's brief; the prompt treats them as data only.
      sections.push({ tag: "brief", text: briefLines(brief) });
    }
  }
  if (view.page === "dashboard" || view.page === "skills") {
    sections.push({ tag: "briefs", text: briefListLines(await briefs.list(account.id)) });
  }
  if (view.page === "skills" || view.page === "brief") {
    sections.push({ tag: "experience", text: experienceLines(await experience.list(account.id)) });
  }
  if (view.page === "education") {
    sections.push({
      tag: "resources",
      text: resourceLines(await resources.list(account.id), list),
    });
    // Only the plan builder offers revise_plan and sends its preview.
    if (context.plan && request.services.includes("revise_plan")) {
      sections.push({ tag: "plan", text: planLines(context.plan) });
    }
  }

  return { sections, page: PAGE_LINES[view.page], skills: list, sessions };
}
