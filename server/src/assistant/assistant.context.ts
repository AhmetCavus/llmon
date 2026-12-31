import {
  filterSkills,
  isPlausibleToday,
  namesSkill,
  passageText,
  progressSummary,
  timeBySkill,
  isFreeFocus,
  plannedSessions,
  scheduledMinutes,
  sessionState,
  sortSessions,
  weekOf,
  type AssistantRequest,
  type Brief,
  type Progress,
  type Resource,
  type Session,
  type Skill,
} from "@llmon/shared";
import * as briefs from "../briefs/briefs.repository.js";
import * as experience from "../experience/experience.repository.js";
import type { Account } from "../platform/access.js";
import * as knowledge from "../knowledge/knowledge.repository.js";
import { periodSessions } from "../progress/progress.service.js";
import * as roles from "../roles/roles.repository.js";
import { docIndexLines, experienceLines, knowledgeLines, roleLines } from "./assistant.lines.js";
import * as resources from "../resources/resources.repository.js";
import { weekSessions } from "../sessions/sessions.service.js";
import { docLabels, findPassages } from "../skills/docs.retrieval.js";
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
  profile:
    "Profile, Skills page: the learner's skill profile with levels, targets and learning status.",
  roles:
    "Profile, Roles page: the roles the learner holds or aims for, their requirements and how well the learner's skills cover them.",
  knowledge:
    "Profile, Knowledge page: the technologies, architectures, patterns, practices and guidelines the learner knows or wants to know, with the skills and roles they belong to. They have no levels and do not count toward a role's coverage.",
  projects: "Profile, Projects page: the learner's project briefs and how far their reviews are.",
  experience: "Profile, Experience page: the learner's experience entries, by hand or from a CV.",
  brief:
    "One project brief's review: its requirements, how they compare with the learner's experience, and the learner's decisions.",
  education:
    "The Education Plan: this week's learning sessions, their priorities and kept resources.",
  progress:
    "Progress: the learning time, sessions completed and skills practised in the week or month shown, and the time by skill.",
  materials:
    "Materials: the learner's notes, learning cards and questions from Focus and their own, filtered by skill, role and tag. Their contents are private and not shared with you; you can only open other pages from here.",
  account:
    "The account page: name, email and role. Password, two-factor sign-in, leaving llmon and deleting the account are on the yappai account settings it links to (auth.yappai.de).",
};

function strategyLine(strategy: NonNullable<Skill["strategy"]>): string {
  return [
    strategy.kind,
    strategy.certifications.map(({ name }) => `"${clip(name, 120)}"`).join(", "),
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
  const planned = plannedSessions(list);
  const lines = sortSessions(list).map((session) => {
    const state = sessionState(session, today);
    return `- id ${session.id} · ${session.date} ${session.start} · ${session.minutes} min · ${session.title} (goal: ${name(session.skillId)}) · priority ${session.priority} · ${isFreeFocus(session) ? "free focus, done" : session.done ? "done" : state}`;
  });
  return [
    `Week from ${week[0]} to ${week[6]}; today is ${today}.`,
    `Planned: ${planned.length} sessions, ${scheduledMinutes(list)} minutes; done: ${planned.filter((session) => session.done).length}.`,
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

/** The period Progress shows: its figures and time by skill, without evidence. */
function progressLines(progress: Progress, skillList: Skill[]): string {
  const summary = progressSummary(progress.sessions);
  const name = (id: string) => skillList.find((skill) => skill.id === id)?.name ?? "";
  const bySkill = timeBySkill(progress.sessions).map(
    (entry) =>
      `- ${name(entry.skillId)}: ${entry.minutes} min completed (${Math.round(entry.share * 100)} %)`,
  );
  return [
    `Shown: the ${progress.period.unit} from ${progress.period.from} to ${progress.period.to}.`,
    `Learning time: ${summary.completedMinutes} of ${summary.plannedMinutes} planned minutes completed.`,
    `Sessions completed: ${summary.completed} of ${summary.total}.`,
    `Skills practised: ${summary.skillsPractised}.`,
    bySkill.length > 0 ? `Time by skill:\n${bySkill.join("\n")}` : "No sessions in this period.",
  ].join("\n");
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

/** How much documentation one question gets. */
const DOC_PASSAGES = { passages: 6, characters: 6_000 };

/**
 * Documentation for a question, on every page: the passages that fit it and the message before
 * it, and which entries the skills in question have. A skill is in question when one of the
 * two messages names it or the open plan preview is for it; on the Skills page the index
 * covers all skills.
 */
async function documentationSections(
  account: Account,
  request: AssistantRequest,
  list: Skill[],
): Promise<AssistantContext["sections"]> {
  const labels = await docLabels(account.id);
  if (labels.size === 0) {
    return [];
  }
  const previous = request.history.filter((turn) => turn.role === "user").at(-1)?.content ?? "";
  const goal = request.context.plan?.goal;
  const inQuestion = list.filter(
    (skill) => skill.name === goal || namesSkill(`${request.message}\n${previous}`, skill),
  );
  const passages = await findPassages(account.id, list, {
    question: request.message,
    background: previous,
    boost: inQuestion.map((skill) => skill.id),
    limits: DOC_PASSAGES,
  });
  const index = docIndexLines(request.view.page === "profile" ? list : inQuestion, labels);
  return [
    ...(passages.length > 0
      ? [{ tag: "documentation", text: passages.map(passageText).join("\n\n") }]
      : []),
    ...(index ? [{ tag: "documentation_index", text: index }] : []),
  ];
}

/** Reads what the open page is about; everything is scoped to the signed-in learner. */
export async function buildContext(
  account: Account,
  request: AssistantRequest,
): Promise<AssistantContext> {
  const { view, context } = request;
  const list = await skills.list(account.id);
  const sections: AssistantContext["sections"] = [
    { tag: "skills", text: skillLines(list, view.page === "profile" || view.page === "brief") },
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

  if (view.page === "progress" && today && context.period) {
    const shown = await periodSessions(account.id, context.period.unit, context.period.from, today);
    if (shown) {
      sections.push({ tag: "progress", text: progressLines(shown, list) });
    }
  }

  if (view.page === "brief" && view.briefId) {
    const brief = await briefs.find(account.id, view.briefId);
    if (brief) {
      // Requirements come from a third party's brief; the prompt treats them as data only.
      sections.push({ tag: "brief", text: briefLines(brief) });
    }
  }
  if (view.page === "roles") {
    sections.push({ tag: "roles", text: roleLines(await roles.list(account.id), list) });
  }
  if (view.page === "knowledge") {
    sections.push({
      tag: "knowledge",
      text: knowledgeLines(await knowledge.list(account.id), list, await roles.list(account.id)),
    });
  }
  const showsBriefList = view.page === "dashboard" || view.page === "projects";
  if (showsBriefList) {
    sections.push({ tag: "briefs", text: briefListLines(await briefs.list(account.id)) });
  }
  const showsExperience = view.page === "experience" || view.page === "brief";
  if (showsExperience) {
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

  sections.push(...(await documentationSections(account, request, list)));

  return { sections, page: PAGE_LINES[view.page], skills: list, sessions };
}
