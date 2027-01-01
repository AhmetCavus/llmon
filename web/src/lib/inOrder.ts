import { useCallback, useRef } from "react";

/** Runs tasks one after the other, so two answers to the same card or question keep their order. */
export function useInOrder() {
  const last = useRef<Promise<unknown>>(Promise.resolve());
  return useCallback(<T>(task: () => Promise<T>): Promise<T> => {
    const result = last.current.then(task);
    // A failed task must not hold back the ones after it.
    last.current = result.catch(() => undefined);
    return result;
  }, []);
}
