import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  toApiError,
  type BriefSummary,
  type Copy,
  type Experience,
  type ModelStatus,
  type Skill,
} from "@llmon/shared";
import { usePreferences } from "./preferences";
import type { Session } from "./session";

/**
 * The learner's experience, skills and briefs, loaded once for the workspace and refreshed
 * after every change, so the Dashboard, the Skills page and the brief review agree.
 */
type Learning = {
  session: Session;
  loaded: boolean;
  skills: Skill[];
  experience: Experience[];
  briefs: BriefSummary[];
  model: ModelStatus | null;
  /** Reloads everything (or the named parts) from the API. */
  refresh: (...parts: ("skills" | "experience" | "briefs" | "model")[]) => Promise<void>;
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
    model_unavailable: copy.model.errors.model_unavailable,
    too_large: copy.common.tooLarge,
  };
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
  const [model, setModel] = useState<ModelStatus | null>(null);
  const [loaded, setLoaded] = useState(false);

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

  const refresh = useCallback(
    async (...parts: ("skills" | "experience" | "briefs" | "model")[]) => {
      const all = parts.length === 0;
      const want = (part: (typeof parts)[number]) => all || parts.includes(part);
      try {
        await Promise.all([
          want("skills") && api.skills().then(setSkills),
          want("experience") && api.experience().then(setExperience),
          want("briefs") && api.briefs().then(setBriefs),
          want("model") &&
            api
              .modelStatus()
              .then(setModel)
              .catch(() => setModel({ available: false, model: "" })),
        ]);
      } catch (error) {
        failure(error);
      } finally {
        setLoaded(true);
      }
    },
    [api, failure],
  );

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo(
    () => ({ session, loaded, skills, experience, briefs, model, refresh, failure }),
    [session, loaded, skills, experience, briefs, model, refresh, failure],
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
