import { useCallback, useEffect, useState } from "react";
import { toApiError, type AccountInfo } from "@llmon/shared";
import { Icon } from "../components/Icon";
import { usePreferences } from "../lib/preferences";
import type { Session } from "../lib/session";

/** Turns an API failure into one sentence; an expired session signs out instead. */
function useFailure(session: Session) {
  const { copy } = usePreferences();
  const { signOut } = session;
  return useCallback(
    (failure: unknown): string => {
      const error = toApiError(failure);
      if (error.isUnauthorized) {
        signOut(copy.common.sessionExpired);
        return "";
      }
      return copy.common.error;
    },
    [copy, signOut],
  );
}

/** Password, second factor and account deletion live in yappio-auth, for every yappai app. */
function SecurityCard({ session }: { session: Session }) {
  const { copy } = usePreferences();
  return (
    <section className="card">
      <h2>{copy.account.securityTitle}</h2>
      <p className="muted card-lead">{copy.account.securityLead}</p>
      <div className="form-actions">
        <a className="btn small" href={session.accountUrl}>
          <Icon name="shield" size={16} /> {copy.account.securityLink}
        </a>
      </div>
    </section>
  );
}

/** Who you are signed in as, and the way to your yappai account settings. */
export function AccountPage({ session }: { session: Session }) {
  const { copy } = usePreferences();
  const failureText = useFailure(session);
  const [account, setAccount] = useState<AccountInfo | null>(null);
  const [error, setError] = useState("");
  const { api } = session;

  const load = useCallback(() => {
    void api
      .account()
      .then((next) => {
        setAccount(next);
        setError("");
      })
      .catch((failure: unknown) => setError(failureText(failure)));
  }, [api, failureText]);

  useEffect(load, [load]);

  return (
    <div className="page page-narrow">
      <header className="page-header">
        <div>
          <h1>{copy.account.title}</h1>
          <p className="page-lead">{copy.account.lead}</p>
        </div>
      </header>
      {error && (
        <p className="alert error" role="alert">
          {error}
        </p>
      )}
      {!account && !error && <p className="muted">{copy.common.loading}</p>}
      {account && (
        <div className="account-sections">
          <section className="card">
            <h2>{copy.account.profileTitle}</h2>
            <dl className="account-facts">
              <div>
                <dt>{copy.account.name}</dt>
                <dd>{account.name}</dd>
              </div>
              <div>
                <dt>{copy.auth.email}</dt>
                <dd>{account.email}</dd>
              </div>
              {account.role !== "user" && (
                <div>
                  <dt>{copy.account.role}</dt>
                  <dd>{copy.account.roles[account.role]}</dd>
                </div>
              )}
            </dl>
            <div className="form-actions">
              <button type="button" className="btn small" onClick={() => session.signOut()}>
                <Icon name="logout" size={16} /> {copy.auth.logout}
              </button>
            </div>
          </section>
          <SecurityCard session={session} />
        </div>
      )}
    </div>
  );
}
