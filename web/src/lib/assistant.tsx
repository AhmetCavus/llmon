import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
  type ReactNode,
} from "react";
import {
  ASSISTANT_LIMITS,
  localIntent,
  takeSentences,
  toApiError,
  type AssistantAction,
  type AssistantJob,
  type AssistantPlan,
  type AssistantService,
  type AssistantTurn,
  type AssistantView,
  type NavigationTarget,
  type ProgressUnit,
  type SkillStatus,
} from "@llmon/shared";
import { useLearning } from "./learning";
import { usePreferences } from "./preferences";
import { navigate, profilePageOf, profilePath, PROJECT_PATH } from "./router";
import type { Session } from "./session";
import { isPlainShortcut, SHORTCUTS_EVENT } from "./shortcuts";
import { useSpeaker, useVoiceInput, type VoiceInputError } from "./voice";

/** What a page lets the assistant do. Each handler uses the page's own state and API. */
export type AssistantHandlers = {
  add_skill: (input: { name: string; status: SkillStatus }) => Promise<void>;
  set_skill_status: (input: { skillIds: string[]; status: SkillStatus }) => Promise<void>;
  build_plan: (skillId: string) => void;
  complete_session: (sessionId: string) => Promise<void>;
  revise_plan: (feedback: string) => void;
};

export type PageRegistration = {
  services: Partial<AssistantHandlers>;
  /** The plan preview on screen, sent with each question while the page offers revise_plan. */
  plan?: AssistantPlan | null;
  /** The period Progress shows; the server reads its figures. */
  period?: { unit: ProgressUnit; from: string } | null;
};

export type AssistantPhase = "idle" | "listening" | "thinking" | "answering" | "speaking";

/** The latest question and its answer. Older turns live in the history. */
export type Exchange = {
  question: string;
  reply: string;
  pending: boolean;
  /** Queue position while waiting for the model. */
  position: number;
  /** What the assistant did, for the confirmation chip. */
  done: Exclude<AssistantAction["kind"], "none"> | null;
  problem: string;
};

type Assistant = {
  phase: AssistantPhase;
  exchange: Exchange | null;
  history: AssistantTurn[];
  view: AssistantView & { page: NonNullable<AssistantView["page"]> };
  services: AssistantService[];
  interim: string;
  voiceProblem: VoiceInputError;
  voiceSupported: boolean;
  speakerSupported: boolean;
  speakReplies: boolean;
  writing: boolean;
  send: (text: string, viaVoice?: boolean) => Promise<void>;
  talk: () => void;
  stop: () => void;
  dismiss: () => void;
  clear: () => void;
  toggleSpeak: () => void;
  setWriting: (on: boolean) => void;
  /** llmon asks something in its own words, without the model, and opens the field. */
  ask: (question: string) => void;
  register: (registration: MutableRefObject<PageRegistration>) => () => void;
  /** Re-reads the active page's services after they changed. */
  announce: () => void;
  /** The open dialog the dock is shown in, so it stays usable above the modal. */
  dockHost: HTMLElement | null;
  hostDock: (element: HTMLElement) => () => void;
};

const AssistantContext = createContext<Assistant | null>(null);

/** What is on screen, from the address alone. */
export function assistantViewOf(path: string): Assistant["view"] {
  const brief = PROJECT_PATH.exec(path);
  if (brief) {
    return { page: "brief", briefId: brief[1]! };
  }
  const profilePage = profilePageOf(path);
  if (profilePage) {
    return { page: profilePage === "skills" ? "profile" : profilePage, briefId: null };
  }
  const page = path.startsWith("/education")
    ? "education"
    : path.startsWith("/progress")
      ? "progress"
      : path.startsWith("/materials")
        ? "materials"
        : path.startsWith("/account")
          ? "account"
          : "dashboard";
  return { page, briefId: null };
}

const pathOf = (target: NavigationTarget) => {
  if (target === "profile") {
    return profilePath("skills");
  }
  const isProfilePage =
    target === "roles" ||
    target === "knowledge" ||
    target === "projects" ||
    target === "experience";
  return isProfilePage ? profilePath(target) : `/${target}`;
};

const HISTORY_KEY = "llmon.assistant.history";
const SPEAK_KEY = "llmon.assistant.speak";

function readStorage(storage: "session" | "local", key: string): string | null {
  try {
    return (storage === "session" ? window.sessionStorage : window.localStorage).getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(storage: "session" | "local", key: string, value: string | null) {
  try {
    const target = storage === "session" ? window.sessionStorage : window.localStorage;
    if (value === null) {
      target.removeItem(key);
    } else {
      target.setItem(key, value);
    }
  } catch {
    // Only a convenience.
  }
}

function restoreHistory(): AssistantTurn[] {
  try {
    const parsed = JSON.parse(readStorage("session", HISTORY_KEY) ?? "[]") as AssistantTurn[];
    return Array.isArray(parsed) ? parsed.slice(-40) : [];
  } catch {
    return [];
  }
}

/** Space presses buttons and links; only on the page itself does it start listening. */
const isControl = (target: EventTarget | null) =>
  target instanceof Element &&
  Boolean(target.closest("button, a, summary, [role='button'], [contenteditable='true']"));

/**
 * The assistant on every signed-in page: it listens, answers, knows which page is open and
 * carries out that page's services. Pages offer services through `useAssistantPage`. The
 * conversation stays in this browser tab (session storage), never on the server.
 */
export function AssistantProvider({
  session,
  path,
  children,
}: {
  session: Session;
  path: string;
  children: ReactNode;
}) {
  const { copy, locale, toggleTheme } = usePreferences();
  const { today } = useLearning();
  const text = copy.assistant;
  const speechLocale = locale === "de" ? "de-DE" : "en-GB";
  const view = useMemo(() => assistantViewOf(path), [path]);
  const [history, setHistory] = useState<AssistantTurn[]>(restoreHistory);
  const [exchange, setExchange] = useState<Exchange | null>(null);
  const [writing, setWriting] = useState(false);
  const [speakReplies, setSpeakReplies] = useState(() => readStorage("local", SPEAK_KEY) === "on");
  const [services, setServices] = useState<AssistantService[]>([]);
  /**
   * The pages and dialogs offering services, oldest first; the newest one is active, so a
   * dialog's services win while it is open and the page's return when it closes.
   */
  const pages = useRef<MutableRefObject<PageRegistration>[]>([]);
  const [dockHost, setDockHost] = useState<HTMLElement | null>(null);
  const job = useRef<{ id: string; cancelled: boolean } | null>(null);
  const spoken = useRef("");
  const spaceHeldSince = useRef(0);
  const sendRef = useRef<Assistant["send"]>(async () => {});
  const speaker = useSpeaker(speechLocale);
  const voice = useVoiceInput(speechLocale, (transcript) => void sendRef.current(transcript, true));

  useEffect(() => {
    writeStorage("session", HISTORY_KEY, JSON.stringify(history.slice(-40)));
  }, [history]);

  const announce = useCallback(() => {
    const active = pages.current.at(-1)?.current.services ?? {};
    setServices((Object.keys(active) as AssistantService[]).filter((name) => active[name]).sort());
  }, []);

  const register = useCallback(
    (registration: MutableRefObject<PageRegistration>) => {
      pages.current = [...pages.current, registration];
      announce();
      return () => {
        pages.current = pages.current.filter((entry) => entry !== registration);
        announce();
      };
    },
    [announce],
  );

  const hostDock = useCallback((element: HTMLElement) => {
    setDockHost(element);
    return () => setDockHost((current) => (current === element ? null : current));
  }, []);

  const cancelSpeech = speaker.cancel;
  const ask = useCallback(
    (question: string) => {
      cancelSpeech();
      setExchange({
        question: "",
        reply: question,
        pending: false,
        position: 0,
        done: null,
        problem: "",
      });
      setHistory((previous) => [...previous, { role: "assistant", content: question }]);
      setWriting(true);
    },
    [cancelSpeech],
  );

  const settle = (patch: Partial<Exchange>) =>
    setExchange((current) => current && { ...current, ...patch });

  /** Carries out what the model chose, through the page's own handlers. */
  const act = useCallback(async (action: AssistantAction): Promise<boolean> => {
    const handlers = pages.current.at(-1)?.current.services ?? {};
    switch (action.kind) {
      case "none":
        return false;
      case "navigate":
        navigate(pathOf(action.target));
        return true;
      case "add_skill":
        if (!handlers.add_skill) return false;
        await handlers.add_skill({ name: action.name, status: action.status });
        return true;
      case "set_skill_status":
        if (!handlers.set_skill_status) return false;
        await handlers.set_skill_status({ skillIds: action.skillIds, status: action.status });
        return true;
      case "build_plan":
        if (!handlers.build_plan) return false;
        handlers.build_plan(action.skillId);
        return true;
      case "complete_session":
        if (!handlers.complete_session) return false;
        await handlers.complete_session(action.sessionId);
        return true;
      case "revise_plan":
        if (!handlers.revise_plan) return false;
        handlers.revise_plan(action.feedback);
        return true;
    }
  }, []);

  const speakPart = (reply: string, aloud: boolean, final: boolean) => {
    if (!aloud) {
      return;
    }
    const fresh = reply.slice(spoken.current.length);
    if (!fresh) {
      return;
    }
    const { sentences, rest } = takeSentences(fresh);
    sentences.forEach(speaker.say);
    spoken.current = reply.slice(0, reply.length - rest.length);
    if (final && rest.trim()) {
      speaker.say(rest);
      spoken.current = reply;
    }
  };

  const send = useCallback(
    async (raw: string, viaVoice = false) => {
      const message = raw.trim().slice(0, ASSISTANT_LIMITS.message);
      if (!message || job.current) {
        return;
      }
      // A typed conversation goes on in the open field; speaking closes it.
      if (viaVoice) {
        setWriting(false);
      }
      speaker.cancel();
      spoken.current = "";
      const aloud = speakReplies || viaVoice;
      const start: Exchange = {
        question: message,
        reply: "",
        pending: true,
        position: 0,
        done: null,
        problem: "",
      };

      const intent = localIntent(message);
      if (intent) {
        let reply: string;
        if (intent.kind === "navigate") {
          navigate(pathOf(intent.target));
          reply = text.opened(text.targets[intent.target]);
        } else if (intent.kind === "theme") {
          toggleTheme();
          reply = text.theme;
        } else {
          setHistory([]);
          reply = text.cleared;
        }
        setExchange({ ...start, reply, pending: false });
        if (aloud) {
          speaker.say(reply);
        }
        return;
      }

      setExchange(start);
      const registration = pages.current.at(-1)?.current;
      const offered = (Object.keys(registration?.services ?? {}) as AssistantService[]).filter(
        (name) => registration?.services[name],
      );
      let current: AssistantJob;
      try {
        current = await session.api.askAssistant({
          message,
          locale,
          voice: viaVoice,
          view,
          services: offered,
          context: {
            today,
            plan: offered.includes("revise_plan") ? (registration?.plan ?? null) : null,
            period: view.page === "progress" ? (registration?.period ?? null) : null,
          },
          history: history.slice(-ASSISTANT_LIMITS.history).map((turn) => ({
            ...turn,
            content: turn.content.slice(0, ASSISTANT_LIMITS.historyText),
          })),
        });
      } catch (failure) {
        const error = toApiError(failure);
        if (error.isUnauthorized) {
          session.signOut(copy.common.sessionExpired);
          return;
        }
        settle({
          pending: false,
          problem:
            error.code === "too_many_attempts"
              ? text.errors.tooMany
              : error.isNetwork
                ? text.errors.offline
                : text.errors.unavailable,
        });
        return;
      }

      const handle = { id: current.id, cancelled: false };
      job.current = handle;
      try {
        while (current.state === "queued" || current.state === "reading") {
          await new Promise((resolve) => window.setTimeout(resolve, current.partial ? 450 : 800));
          if (handle.cancelled) {
            return;
          }
          current = await session.api.assistantJob(handle.id);
          if (handle.cancelled) {
            return;
          }
          settle({ reply: current.partial, position: current.position });
          speakPart(current.partial, aloud, false);
        }
        if (current.state === "failed" || !current.answer) {
          settle({
            pending: false,
            problem:
              current.error === "timeout"
                ? text.errors.timeout
                : current.error === "model_unavailable"
                  ? text.errors.unavailable
                  : text.errors.failed,
          });
          return;
        }
        const { reply, action } = current.answer;
        let done: Exchange["done"] = null;
        let problem = "";
        try {
          if (action.kind !== "none" && (await act(action))) {
            done = action.kind;
          }
        } catch (failure) {
          if (toApiError(failure).isUnauthorized) {
            session.signOut(copy.common.sessionExpired);
            return;
          }
          problem = text.errors.action;
        }
        const finalReply = reply || (done ? text.done[done] : "");
        settle({ reply: finalReply, pending: false, done, problem });
        speakPart(finalReply, aloud, true);
        setHistory((previous) => [
          ...previous,
          { role: "user", content: message },
          ...(finalReply ? [{ role: "assistant" as const, content: finalReply }] : []),
        ]);
      } catch (failure) {
        if (handle.cancelled) {
          return;
        }
        const error = toApiError(failure);
        if (error.isUnauthorized) {
          session.signOut(copy.common.sessionExpired);
          return;
        }
        settle({
          pending: false,
          problem: error.isNetwork ? text.errors.offline : text.errors.failed,
        });
      } finally {
        if (job.current === handle) {
          job.current = null;
        }
      }
    },
    [act, copy, history, locale, session, speakReplies, speaker, text, today, toggleTheme, view],
  );
  sendRef.current = send;

  const stop = useCallback(() => {
    const running = job.current;
    if (running) {
      running.cancelled = true;
      job.current = null;
      void session.api.cancelAssistant(running.id).catch(() => undefined);
      setExchange((current) => (current?.pending ? null : current));
    }
    speaker.cancel();
    voice.stop();
  }, [session.api, speaker, voice]);

  const talk = useCallback(() => {
    speaker.cancel();
    if (voice.listening) {
      voice.stop();
    } else if (!job.current) {
      setWriting(false);
      voice.start();
    }
  }, [speaker, voice]);

  const toggleSpeak = useCallback(() => {
    setSpeakReplies((previous) => {
      writeStorage("local", SPEAK_KEY, previous ? null : "on");
      if (previous) {
        speaker.cancel();
      }
      return !previous;
    });
  }, [speaker]);

  // A finished answer steps aside after a while, unless it asks something.
  useEffect(() => {
    if (!exchange || exchange.pending || speaker.speaking || voice.listening) {
      return;
    }
    if (exchange.reply.trim().endsWith("?") || exchange.problem) {
      return;
    }
    const timer = window.setTimeout(
      () => setExchange(null),
      Math.min(40_000, 10_000 + exchange.reply.length * 60),
    );
    return () => window.clearTimeout(timer);
  }, [exchange, speaker.speaking, voice.listening]);

  // Keys that reach the assistant from anywhere; Esc silences it before the page reacts.
  // The shell owns 1–4, D and ?; these are the assistant's own.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (document.querySelector("dialog[open]")) {
        return;
      }
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "j") {
        event.preventDefault();
        talk();
        return;
      }
      if (event.key === "Escape") {
        const busy = job.current || speaker.speaking || voice.listening;
        if (busy || writing || exchange) {
          event.preventDefault();
          event.stopPropagation();
          stop();
          setWriting(false);
          if (!busy) {
            setExchange(null);
          }
        }
        return;
      }
      if (!isPlainShortcut(event)) {
        return;
      }
      if (event.code === "Space") {
        if (isControl(event.target) || !voice.supported) {
          return;
        }
        // Space belongs to the assistant outside fields; without this the page would scroll.
        event.preventDefault();
        if (!event.repeat && !voice.listening && !job.current) {
          spaceHeldSince.current = Date.now();
          speaker.cancel();
          voice.start();
        }
      } else if (event.key === "/") {
        event.preventDefault();
        setWriting(true);
      } else if (event.key.toLowerCase() === "v" && speaker.supported && !event.shiftKey) {
        event.preventDefault();
        toggleSpeak();
      }
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code !== "Space" || !spaceHeldSince.current) {
        return;
      }
      const held = Date.now() - spaceHeldSince.current;
      spaceHeldSince.current = 0;
      // A quick tap keeps listening until a pause; a real hold ends on release.
      if (held > 400) {
        voice.stop();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
    };
  });

  // Leaving the workspace ends a running answer.
  useEffect(
    () => () => {
      const running = job.current;
      if (running) {
        running.cancelled = true;
        void session.api.cancelAssistant(running.id).catch(() => undefined);
      }
    },
    [session.api],
  );

  const phase: AssistantPhase = voice.listening
    ? "listening"
    : exchange?.pending
      ? exchange.reply
        ? "answering"
        : "thinking"
      : speaker.speaking
        ? "speaking"
        : "idle";

  const value: Assistant = {
    phase,
    exchange,
    history,
    view,
    services,
    interim: voice.interim,
    voiceProblem: voice.error,
    voiceSupported: voice.supported,
    speakerSupported: speaker.supported,
    speakReplies,
    writing,
    send,
    talk,
    stop,
    dismiss: () => setExchange(null),
    clear: () => {
      setHistory([]);
      setExchange(null);
    },
    toggleSpeak,
    setWriting,
    ask,
    register,
    announce,
    dockHost,
    hostDock,
  };

  return <AssistantContext.Provider value={value}>{children}</AssistantContext.Provider>;
}

export function useAssistant(): Assistant {
  const value = useContext(AssistantContext);
  if (!value) {
    throw new Error("useAssistant must be used inside AssistantProvider.");
  }
  return value;
}

/** Opens the shell's keyboard overview, which also lists the assistant's keys. */
export const openShortcuts = () => window.dispatchEvent(new Event(SHORTCUTS_EVENT));

/**
 * Lets the open page offer its services to the assistant. Handlers always see the page's
 * latest state; the set of services is re-announced when it changes.
 */
export function useAssistantPage(registration: PageRegistration): void {
  const assistant = useContext(AssistantContext);
  const latest = useRef(registration);
  latest.current = registration;
  const names = Object.keys(registration.services)
    .filter((key) => registration.services[key as AssistantService])
    .sort()
    .join(",");
  const register = assistant?.register;
  const announce = assistant?.announce;
  // Registered once, so the place in the stack stays; changed services are re-announced.
  useEffect(() => register?.(latest), [register]);
  useEffect(() => announce?.(), [announce, names]);
}

/** Shows the dock inside a dialog while it is open; outside the workspace it does nothing. */
export function useDockHost(element: HTMLElement | null, enabled: boolean): void {
  const hostDock = useContext(AssistantContext)?.hostDock;
  useEffect(
    () => (enabled && element && hostDock ? hostDock(element) : undefined),
    [element, enabled, hostDock],
  );
}
