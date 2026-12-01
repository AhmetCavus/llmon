import { useEffect, useRef } from "react";
import { SiteFooter } from "../components/SiteFooter";
import { BrandMark } from "../components/BrandMark";
import { usePreferences } from "../lib/preferences";
import { afterSignIn, linkHandler } from "../lib/router";
import type { Session } from "../lib/session";

/**
 * Signing in and registering happen on yappio-auth, in llmon's look, so this page sends the
 * person there right away. It shows itself only when a sign-in came back without success (an
 * error, or "Back to llmon" on yappio-auth), so that cannot loop.
 */
export function AuthPage({ session }: { session: Session }) {
  const { copy } = usePreferences();
  const leaving = !session.error;
  const sent = useRef(false);

  useEffect(() => {
    if (leaving && !sent.current) {
      sent.current = true;
      session.signIn(afterSignIn());
    }
  }, [leaving, session]);

  if (leaving) {
    return null;
  }
  return (
    <main className="auth">
      <a className="brand" href="/" onClick={linkHandler("/")}>
        <BrandMark size={34} />
        <span>llmon</span>
      </a>
      <section className="auth-card">
        <h1>{copy.auth.loginTitle}</h1>
        <p className="alert error" role="alert">
          {session.error}
        </p>
        <button
          className="button large"
          type="button"
          onClick={() => session.signIn(afterSignIn())}
        >
          {copy.auth.login}
        </button>
      </section>
      <SiteFooter />
    </main>
  );
}
