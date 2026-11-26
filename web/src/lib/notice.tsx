import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";

type Notice = { notify: (message: string) => void };

const NoticeContext = createContext<Notice>({ notify: () => undefined });

/** A short status line at the bottom of the screen, read out by screen readers. */
export function NoticeProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState("");
  const timer = useRef<number>();
  const notify = useCallback((next: string) => {
    setMessage(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMessage(""), 2600);
  }, []);
  return (
    <NoticeContext.Provider value={{ notify }}>
      {children}
      <div id="notice" className={message ? "show" : ""} role="status" aria-live="polite">
        {message}
      </div>
    </NoticeContext.Provider>
  );
}

export function useNotice(): Notice {
  return useContext(NoticeContext);
}
