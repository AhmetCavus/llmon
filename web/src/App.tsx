import { useEffect } from "react";
import { Shell } from "./components/Shell";
import { LEGAL_PAGES } from "./lib/legal";
import { NoticeProvider } from "./lib/notice";
import { PreferencesProvider, usePreferences } from "./lib/preferences";
import {
  focusSessionOf,
  freeFocusSkillOf,
  HOME,
  isSignedInPath,
  legacyPath,
  navigate,
  profilePageOf,
  PROJECT_PATH,
  signInFor,
  useRoute,
  viewOf,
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
import { MaterialsPage } from "./pages/MaterialsPage";
import { FocusScreen, FreeFocusScreen } from "./components/focus/FocusScreen";
import { ProfilePage } from "./pages/ProfilePage";
import { AssistantProvider } from "./lib/assistant";
import { FocusStartProvider } from "./lib/focusStart";
import { LearningProvider } from "./lib/learning";

const PUBLIC_PATHS = ["/", "/login", "/signup"];

// An old or bare address (`/skills…`, `/profile`) is rewritten before anything reads it, so the
// session restore and the router only ever see current addresses.
const startAddress = legacyPath(location.pathname, location.search);
if (startAddress) {
  history.replaceState(null, "", `${startAddress}${location.hash}`);
}

function asView(path: string): WorkspaceView | null {
  return isSignedInPath(path) ? viewOf(path) : null;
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
  const brief = PROJECT_PATH.exec(path)?.[1];
  if (brief) {
    return <BriefReviewPage key={brief} id={brief} />;
  }
  if (path === "/account") {
    return <AccountPage session={session} />;
  }
  const profilePage = profilePageOf(path);
  if (view === "profile" && profilePage) {
    return <ProfilePage page={profilePage} />;
  }
  if (view === "education") {
    // Focus is a layer over the Education Plan, so closing it returns to the plan.
    const focus = focusSessionOf(path);
    return (
      <>
        <EducationPage />
        {focus && <FocusScreen key={focus} sessionId={focus} />}
      </>
    );
  }
  if (view === "progress") {
    return <ProgressPage />;
  }
  if (view === "materials") {
    return <MaterialsPage />;
  }
  // A free focus belongs to no plan, so it lies over the Dashboard.
  const focusSkill = freeFocusSkillOf(path);
  return (
    <>
      <DashboardPage />
      {focusSkill && <FreeFocusScreen key={focusSkill} skillId={focusSkill} />}
    </>
  );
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

  const oldAddress = legacyPath(route.path, route.query.toString());
  useEffect(() => {
    // A link inside the app to an old address leads to its place without a history entry.
    if (oldAddress) {
      navigate(oldAddress, { replace: true });
    }
  }, [oldAddress]);

  useEffect(() => {
    // Nothing moves while the session is being restored or a sign-in is finishing.
    if (legal || session.starting || oldAddress) {
      return;
    }
    if (signedIn && (isPublic || !known)) {
      navigate(HOME, { replace: true });
    } else if (!signedIn && known) {
      navigate(signInFor(route.path), { replace: true });
    } else if (!signedIn && !isPublic) {
      navigate("/", { replace: true });
    }
  }, [isPublic, known, legal, oldAddress, route.path, session.starting, signedIn]);

  useEffect(() => {
    const title = view
      ? copy.views[view].title
      : PROJECT_PATH.test(route.path)
        ? copy.review.briefHeading
        : route.path === "/account"
          ? copy.nav.account
          : freeFocusSkillOf(route.path)
            ? copy.focus.open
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
          <FocusStartProvider>
            <Shell session={session} path={route.path}>
              <SignedInPage path={route.path} view={view} session={session} />
            </Shell>
          </FocusStartProvider>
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
