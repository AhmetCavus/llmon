import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { FocusStartDialog } from "../components/focus/FocusStartDialog";

type StartFocus = (skillId?: string) => void;
const FocusStartContext = createContext<StartFocus | null>(null);

/** Offers the dialog that starts Focus to every page, with a goal chosen when one is given. */
export function FocusStartProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<{ skillId: string | null } | null>(null);
  const start = useCallback<StartFocus>((skillId) => setOpen({ skillId: skillId ?? null }), []);
  return (
    <FocusStartContext.Provider value={start}>
      {children}
      {open && <FocusStartDialog skillId={open.skillId} onClose={() => setOpen(null)} />}
    </FocusStartContext.Provider>
  );
}

export function useFocusStart(): StartFocus {
  const start = useContext(FocusStartContext);
  if (!start) {
    throw new Error("useFocusStart needs a FocusStartProvider");
  }
  return start;
}
