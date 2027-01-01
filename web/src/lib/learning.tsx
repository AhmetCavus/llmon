import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  iconCues,
  localNow,
  toApiError,
  nextWeekOf,
  weekOf,
  type BriefSummary,
  type Copy,
  type Experience,
  type IconSnapshot,
  type KnowledgeItem,
  type ModelStatus,
  type Resource,
  type Session as PlanSession,
  type Skill,
  type SkillRole,
} from "@llmon/shared";
import { publishCues } from "./conceptMotion";
import { usePreferences } from "./preferences";
import type { Session } from "./session";

type Part =
  "skills" | "experience" | "briefs" | "roles" | "knowledge" | "model" | "sessions" | "resources";

/**
 * The learner's experience, skills, roles, knowledge, briefs, this week's sessions and kept resources, loaded
 * once for the workspace and refreshed after every change, so the Dashboard, the Skills page,
 * the Education Plan and the brief review agree. Each refresh after the first also tells the
 * icons what changed (`iconCues`).
 */
type Learning = {
  session: Session;
  loaded: boolean;
  skills: Skill[];
  experience: Experience[];
  briefs: BriefSummary[];
  /** The roles the learner holds or aims for; coverage is worked out from `skills`. */
  roles: SkillRole[];
  /** Technologies, patterns, practices and the like, linked to skills and roles. */
  knowledge: KnowledgeItem[];
  /** False until the items were read once; links must not be edited before that. */
  knowledgeLoaded: boolean;
  model: ModelStatus | null;
  /** This week's sessions, in time order. */
  sessions: PlanSession[];
  /** Next week's sessions: those postponed to it. Never part of this week's figures. */
  nextSessions: PlanSession[];
  resources: Resource[];
  /** The learner's local date and time, updated every minute. */
  today: string;
  now: string;
  /** Monday to Sunday of the current week. */
  week: string[];
  nextWeek: string[];
  /** Reloads everything (or the named parts) from the API. */
  refresh: (...parts: Part[]) => Promise<void>;
  /** One sentence for a failed request; an expired session signs out instead. */
  failure: (error: unknown) => string;
};

const LearningContext = createContext<Learning | null>(null);

export function failureText(copy: Copy, error: unknown): string {
  const apiError = toApiError(error);
  const known: Record<string, string> = {
    too_many_attempts: copy.model.errors.too_many_attempts,
    experience_limit: copy.experience.limit,
    brief_limit: copy.briefs.limit,
    role_limit: copy.roles.limit,
    knowledge_limit: copy.knowledge.limit,
    brief_not_analysed: copy.roles.dialog.briefNotAnalysed,
    model_unavailable: copy.model.errors.model_unavailable,
    too_large: copy.common.tooLarge,
    week_full: copy.plan.errors.week_full,
    not_a_goal: copy.plan.errors.not_a_goal,
    outside_week: copy.plan.errors.outside_week,
    not_postponable: copy.plan.errors.not_postponable,
    next_week_full: copy.plan.errors.next_week_full,
    not_this_week: copy.plan.errors.not_this_week,
    session_limit: copy.plan.errors.session_limit,
    resource_limit: copy.plan.errors.resource_limit,
    not_complete: copy.plan.errors.not_complete,
    card_limit: copy.cards.limit,
    question_limit: copy.questions.limit,
    material_limit: copy.materials.limit,
    page_limit: copy.materials.pages.limit,
    page_storage_limit: copy.materials.pages.storageLimit,
    skill_doc_limit: copy.skillProfile.docs.skillLimit,
    doc_limit: copy.skillProfile.docs.limit,
  };
  if (apiError.code === "session_overlap") {
    return copy.plan.errors.session_overlap(String(apiError.details.title ?? ""));
  }
  if (apiError.isNetwork) {
    return copy.common.offline;
  }
  return known[apiError.code] ?? copy.common.error;
}

export function LearningProvider({ session, children }: { session: Session; children: ReactNode }) {
  const { copy } = usePreferences();
  const { api, signOut } = session;
  const [skills, setSkills] = useState<Skill[]>([]);
  const [experience, setExperience] = useState<Experience[]>([]);
  const [briefs, setBriefs] = useState<BriefSummary[]>([]);
  const [roles, setRoles] = useState<SkillRole[]>([]);
  const [knowledge, setKnowledge] = useState<KnowledgeItem[]>([]);
  const [knowledgeLoaded, setKnowledgeLoaded] = useState(false);
  const [model, setModel] = useState<ModelStatus | null>(null);
  const [sessions, setSessions] = useState<PlanSession[]>([]);
  const [nextSessions, setNextSessions] = useState<PlanSession[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [clock, setClock] = useState(() => localNow());
  const [loaded, setLoaded] = useState(false);
  const { today, now } = clock;
  const week = useMemo(() => weekOf(today), [today]);
  const nextWeek = useMemo(() => nextWeekOf(today), [today]);

  // The local date and time move on every minute; a new day loads that day's week.
  useEffect(() => {
    const timer = window.setInterval(() => setClock(localNow()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const failure = useCallback(
    (error: unknown) => {
      if (toApiError(error).isUnauthorized) {
        signOut(copy.common.sessionExpired);
        return "";
      }
      return failureText(copy, error);
    },
    [copy, signOut],
  );

  /** The skills, roles and knowledge on screen; null until they were loaded once. */
  const shown = useRef<{
    skills: Skill[];
    roles: SkillRole[];
    knowledge: KnowledgeItem[];
  } | null>(null);

  const refresh = useCallback(
    async (...parts: Part[]) => {
      const all = parts.length === 0;
      const want = (part: (typeof parts)[number]) => all || parts.includes(part);
      const before = shown.current;
      const found: Partial<NonNullable<typeof before>> = {};
      try {
        // Every answer counts, even when another request fails.
        const answers = await Promise.allSettled([
          want("skills") && api.skills().then((list) => void (found.skills = list)),
          want("experience") && api.experience().then(setExperience),
          want("briefs") && api.briefs().then(setBriefs),
          want("roles") && api.roles().then((list) => void (found.roles = list)),
          want("knowledge") && api.knowledge().then((list) => void (found.knowledge = list)),
          want("model") &&
            api
              .modelStatus()
              .then(setModel)
              .catch(() => setModel({ available: false, model: "", assistant: false })),
          want("sessions") && api.sessions(week[0]!, today).then(setSessions),
          want("sessions") && api.sessions(nextWeek[0]!, today).then(setNextSessions),
          want("resources") && api.resources().then(setResources),
        ]);
        const rejected = answers.find((answer) => answer.status === "rejected");
        if (rejected) {
          throw rejected.reason;
        }
      } catch (error) {
        failure(error);
      } finally {
        // Skills, roles and knowledge change on screen together, with what their icons play.
        if (found.skills) {
          setSkills(found.skills);
        }
        if (found.roles) {
          setRoles(found.roles);
        }
        if (found.knowledge) {
          setKnowledge(found.knowledge);
          setKnowledgeLoaded(true);
        }
        const isComplete = Boolean(found.skills && found.roles && found.knowledge);
        if (before) {
          const after: IconSnapshot = { ...before, ...found };
          publishCues(iconCues(before, after));
        }
        if (shown.current) {
          shown.current = { ...shown.current, ...found };
        } else if (isComplete) {
          shown.current = found as NonNullable<typeof before>;
        }
        setLoaded(true);
      }
    },
    [api, failure, today, week, nextWeek],
  );

  // Everything once; afterwards only the sessions when the date changes.
  const started = useRef(false);
  useEffect(() => {
    void refresh(...(started.current ? (["sessions"] as const) : []));
    started.current = true;
  }, [refresh]);

  const value = useMemo(
    () => ({
      session,
      loaded,
      skills,
      experience,
      briefs,
      roles,
      knowledge,
      knowledgeLoaded,
      model,
      sessions,
      nextSessions,
      resources,
      today,
      now,
      week,
      nextWeek,
      refresh,
      failure,
    }),
    [
      session,
      loaded,
      skills,
      experience,
      briefs,
      roles,
      knowledge,
      knowledgeLoaded,
      model,
      sessions,
      nextSessions,
      resources,
      today,
      now,
      week,
      nextWeek,
      refresh,
      failure,
    ],
  );
  return <LearningContext.Provider value={value}>{children}</LearningContext.Provider>;
}

export function useLearning(): Learning {
  const value = useContext(LearningContext);
  if (!value) {
    throw new Error("useLearning needs a LearningProvider");
  }
  return value;
}
