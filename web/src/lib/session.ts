import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createAuth, YappioClient } from "yappio-client";
import { LlmonApi, type AccountInfo, type Copy } from "@llmon/shared";
import { HOME } from "./router";

export const apiBase = import.meta.env.VITE_API_URL || "http://localhost:4200";
/** yappio-auth, where people sign in, register and manage their account. */
export const authIssuer = import.meta.env.VITE_AUTH_ISSUER || "https://auth.yappai.de";
/** The API's resource as registered in yappio-auth; its public address unless set. */
const apiResource = import.meta.env.VITE_API_RESOURCE || apiBase;

/** Set when a silent restore found no session, so this tab does not try again. */
const SIGNED_OUT = "llmon.signedOut";

function remember(signedOut: boolean): void {
  try {
    if (signedOut) {
      sessionStorage.setItem(SIGNED_OUT, "1");
    } else {
      sessionStorage.removeItem(SIGNED_OUT);
    }
  } catch {
    // Without storage, a reload of a workspace page restores once more.
  }
}

function knownSignedOut(): boolean {
  try {
    return sessionStorage.getItem(SIGNED_OUT) === "1";
  } catch {
    return false;
  }
}

export type Session = ReturnType<typeof useSession>;

/**
 * Sign-in through yappio-auth: Authorization Code with PKCE, tokens in memory only. A reload
 * of a page that needs a session restores it with one redirect; the role comes from the API.
 */
export function useSession(copy: Copy, needsSession: (path: string) => boolean) {
  const auth = useMemo(
    () =>
      createAuth({
        issuer: authIssuer,
        clientId: "llmon-web",
        redirectUri: `${window.location.origin}/auth/callback`,
        resource: apiResource,
        locale: () => document.documentElement.lang,
        theme: () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light"),
      }),
    [],
  );
  const client = useMemo(() => new YappioClient({ baseUrl: apiBase, auth }), [auth]);
  const api = useMemo(() => new LlmonApi(client, apiBase), [client]);
  const [profile, setProfile] = useState<AccountInfo | null>(null);
  const [starting, setStarting] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const startOnce = useRef<Promise<boolean> | null>(null);

  useEffect(() => {
    const unsubscribe = auth.subscribe((event) => {
      if (event.type === "signed_out") {
        setProfile(null);
      }
    });
    // One start per page load: React's StrictMode runs this effect twice in development, and
    // a second start would end "starting" while the first one still reads the account.
    startOnce.current ??= start();
    void startOnce.current.then((leaving) => {
      if (!leaving) {
        setStarting(false);
      }
    });
    return unsubscribe;

    /** Resolves `true` when the page is on its way to yappio-auth. */
    async function start(): Promise<boolean> {
      if (auth.isRedirect()) {
        const result = await auth.handleRedirect();
        // handleRedirect put the page's own address back; let the router see it.
        window.dispatchEvent(new PopStateEvent("popstate"));
        if (result.status === "signed_in") {
          remember(false);
          try {
            setProfile(await api.account());
          } catch {
            setError(copy.common.error);
          }
        } else if (result.status === "signed_out") {
          remember(true);
        } else {
          setError(copy.auth.loginFailed);
        }
        return false;
      }
      if (needsSession(window.location.pathname) && !knownSignedOut()) {
        await auth.restore();
        return true;
      }
      return false;
    }
    // Runs once per page load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signIn = useCallback(
    (returnTo = HOME) => {
      remember(false);
      void auth.signIn(returnTo);
    },
    [auth],
  );

  const signOut = useCallback(
    (message = "") => {
      setProfile(null);
      setNotice(message);
      remember(true);
      if (auth.state === "signed_in") {
        // Ends the yappio-auth session too and comes back to the start page.
        void auth.signOut();
      }
    },
    [auth],
  );

  /** Password, second factor and account deletion, on yappio-auth. */
  const accountUrl = `${authIssuer}/account?app=llmon`;

  return {
    client,
    api,
    profile,
    name: profile?.name ?? "",
    starting,
    error,
    notice,
    setError,
    setNotice,
    signIn,
    signOut,
    accountUrl,
  };
}
