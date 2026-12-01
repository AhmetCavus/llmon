import { useCallback, useEffect, useState } from "react";
import {
  LOCALES,
  preferredLocale,
  toApiError,
  type AdminOverview,
  type Locale,
} from "@llmon/shared";
import { Login } from "./Login";
import { Overview } from "./Overview";
import { useAdminSession, type AdminSession } from "./session";

function Dashboard({
  session,
  locale,
  onLocale,
}: {
  session: AdminSession;
  locale: Locale;
  onLocale: (locale: Locale) => void;
}) {
  const copy = LOCALES[locale];
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { api, signOut } = session;

  /** One sentence per failure; an expired or demoted session returns to the login. */
  const failureText = useCallback(
    (failure: unknown): string => {
      const apiError = toApiError(failure);
      if (apiError.isUnauthorized) {
        signOut(copy.common.sessionExpired);
        return "";
      }
      return copy.common.error;
    },
    [copy, signOut],
  );

  const load = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      setOverview(await api.adminOverview());
    } catch (failure) {
      setError(failureText(failure));
    } finally {
      setBusy(false);
    }
  }, [api, failureText]);

  useEffect(() => {
    void load();
    // Once per sign-in: switching the language changes `load` but must not refetch.
  }, [api]);

  return (
    <div className="app">
      <header className="app-header">
        <div className="brand">
          <img src="/lime.png" width={30} height={30} alt="" />
          <div>
            llmon
            <small>{copy.admin.subtitle}</small>
          </div>
        </div>
        <div className="header-actions">
          <span className="muted signed-in-as">{session.profile?.name}</span>
          <select
            value={locale}
            onChange={(event) => onLocale(event.target.value as Locale)}
            aria-label={copy.common.language}
          >
            {(Object.keys(LOCALES) as Locale[]).map((option) => (
              <option key={option} value={option}>
                {option.toUpperCase()}
              </option>
            ))}
          </select>
          <button type="button" className="button ghost small" onClick={() => signOut()}>
            {copy.auth.logout}
          </button>
        </div>
      </header>
      <main className="main">
        <div className="page-heading">
          <h1>{copy.admin.tabs.overview}</h1>
          <button
            type="button"
            className="button ghost small"
            disabled={busy}
            onClick={() => void load()}
          >
            {busy ? copy.common.loading : `${copy.admin.refresh} ↻`}
          </button>
        </div>
        <p className="muted privacy-note">{copy.admin.privacyNote}</p>
        {error && (
          <p className="alert error" role="alert">
            {error}
          </p>
        )}
        {overview && <Overview overview={overview} copy={copy} />}
        {!overview && !error && <p className="muted">{copy.common.loading}</p>}
      </main>
    </div>
  );
}

export default function App() {
  // Kept in memory only: the admin panel stores nothing but the sign-in.
  const [locale, setLocale] = useState<Locale>(() =>
    preferredLocale(navigator.languages ?? [navigator.language]),
  );
  const session = useAdminSession(LOCALES[locale]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  if (session.starting) {
    // Coming back from yappio-auth, or on the way there.
    return null;
  }
  return session.profile ? (
    <Dashboard session={session} locale={locale} onLocale={setLocale} />
  ) : (
    <Login session={session} copy={LOCALES[locale]} />
  );
}
