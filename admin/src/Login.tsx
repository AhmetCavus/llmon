import { useEffect, useRef } from "react";
import type { Copy } from "@llmon/shared";
import type { AdminSession } from "./session";

/**
 * Sends the person to yappio-auth right away; shows itself only with an error, such as a
 * sign-in without the admin role, so that cannot loop.
 */
export function Login({ session, copy }: { session: AdminSession; copy: Copy }) {
  const leaving = !session.error;
  const sent = useRef(false);

  useEffect(() => {
    if (leaving && !sent.current) {
      sent.current = true;
      session.signIn();
    }
  }, [leaving, session]);

  if (leaving) {
    return null;
  }
  return (
    <main className="access">
      <div className="brand">
        <img src="/lime.png" width={34} height={34} alt="" />
        <div>
          llmon
          <small>{copy.admin.subtitle}</small>
        </div>
      </div>
      <section className="access-card">
        <h1>{copy.admin.loginTitle}</h1>
        <p className="alert error" role="alert">
          {session.error}
        </p>
        <button className="button" type="button" onClick={session.signIn}>
          {copy.auth.login}
        </button>
      </section>
    </main>
  );
}
