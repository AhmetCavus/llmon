import { useEffect } from "react";
import { Shell } from "./components/Shell";
import { LEGAL_PAGES } from "./lib/legal";
import { NoticeProvider } from "./lib/notice";
import { PreferencesProvider, usePreferences } from "./lib/preferences";
import {
  BRIEF_PATH,
  HOME,
  isSignedInPath,
  navigate,
  signInFor,
  useRoute,
  WORKSPACE_VIEWS,
  type WorkspaceView,
} from "./lib/router";
import { useSession } from "./lib/session";
import { AccountPage } from "./pages/AccountPage";
import { AuthPage } from "./pages/AuthPage";
import { LandingPage } from "./pages/LandingPage";
import { LegalPage } from "./pages/LegalPage";
import { ProgressPage } from "./pages/ProgressPage";
import { BriefReviewPage } from "./pages/BriefReviewPage";
import { DashboardPage } from "./pages/DashboardPage";
import { EducationPage } from "./pages/EducationPage";
import { SkillsPage } from "./pages/SkillsPage";
import { AssistantProvider } from "./lib/assistant";
import { LearningProvider } from "./lib/learning";

const PUBLIC_PATHS = ["/", "/login", "/signup"];

function asView(path: string): WorkspaceView | null {
  return WORKSPACE_VIEWS.find((view) => path === `/${view}`) ?? null;
}

function SignedInPage({
  path,
  view,
  session,
}: {
  path: string;
  view: WorkspaceView | null;
  session: ReturnType<typeof useSession>;
}) {
  const brief = BRIEF_PATH.exec(path)?.[1];
  if (brief) {
    return <BriefReviewPage key={brief} id={brief} />;
  }
  if (path === "/account") {
    return <AccountPage session={session} />;
  }
  if (view === "skills") {
    return <SkillsPage />;
  }
  if (view === "education") {
    return <EducationPage />;
  }
  if (view === "progress") {
    return <ProgressPage />;
  }
  return <DashboardPage />;
}

function Routes() {
  const { copy } = usePreferences();
  // Opening a workspace page without tokens restores the session first.
  const session = useSession(copy, isSignedInPath);
  const route = useRoute();
  const signedIn = Boolean(session.profile);
  const isPublic = PUBLIC_PATHS.includes(route.path);
  const known = isSignedInPath(route.path);
  // Legal pages are open to everyone, signed in or not.
  const legal = LEGAL_PAGES.find((page) => route.path === `/${page}`);
  const view = asView(route.path);

  useEffect(() => {
    // Nothing moves while the session is being restored or a sign-in is finishing.
    if (legal || session.starting) {
      return;
    }
    if (signedIn && (isPublic || !known)) {
      navigate(HOME, { replace: true });
    } else if (!signedIn && known) {
      navigate(signInFor(route.path), { replace: true });
    } else if (!signedIn && !isPublic) {
      navigate("/", { replace: true });
    }
  }, [isPublic, known, legal, route.path, session.starting, signedIn]);

  useEffect(() => {
    const title = view
      ? copy.views[view].title
      : BRIEF_PATH.test(route.path)
        ? copy.review.briefHeading
        : route.path === "/account"
          ? copy.nav.account
          : "";
    document.title = title ? `${title} · llmon` : `llmon · ${copy.tagline}`;
  }, [copy, route.path, view]);

  if (legal) {
    return <LegalPage page={legal} />;
  }
  if (session.starting) {
    return null;
  }
  if (signedIn) {
    return (
      <LearningProvider session={session}>
        <AssistantProvider session={session} path={route.path}>
          <Shell session={session} path={route.path}>
            <SignedInPage path={route.path} view={view} session={session} />
          </Shell>
        </AssistantProvider>
      </LearningProvider>
    );
  }
  if (route.path === "/login" || route.path === "/signup") {
    return <AuthPage session={session} />;
  }
  return <LandingPage />;
}

export default function App() {
  return (
    <PreferencesProvider>
      <NoticeProvider>
        <Routes />
      </NoticeProvider>
    </PreferencesProvider>
  );
}
