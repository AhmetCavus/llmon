import { useCallback, useEffect, useRef, useState } from "react";

type JobLike = { id: string; state: "queued" | "reading" | "done" | "failed" };

/**
 * Follows a background model task: polls every 2 s while the tab is visible and every 10 s
 * while it is hidden (browsers slow hidden timers anyway). `cancel` stops the task on the
 * server; leaving the dialog without cancelling lets it finish in the background.
 */
export function useModelJob<T extends JobLike>(
  poll: (id: string) => Promise<T>,
  cancelJob: (id: string) => Promise<unknown>,
  onFinished?: (job: T) => void,
) {
  const [job, setJob] = useState<T | null>(null);
  const [error, setError] = useState<unknown>(null);
  const timer = useRef<number>();
  const finished = useRef(onFinished);
  finished.current = onFinished;

  const stop = useCallback(() => window.clearTimeout(timer.current), []);

  const follow = useCallback(
    (started: T) => {
      stop();
      setError(null);
      setJob(started);
      const tick = async (current: T) => {
        if (current.state === "done" || current.state === "failed") {
          finished.current?.(current);
          return;
        }
        timer.current = window.setTimeout(
          async () => {
            try {
              const next = await poll(current.id);
              setJob(next);
              await tick(next);
            } catch (failure) {
              setError(failure);
            }
          },
          document.visibilityState === "visible" ? 2000 : 10_000,
        );
      };
      void tick(started);
    },
    [poll, stop],
  );

  const cancel = useCallback(async () => {
    stop();
    if (job && (job.state === "queued" || job.state === "reading")) {
      await cancelJob(job.id).catch(() => undefined);
    }
    setJob(null);
  }, [cancelJob, job, stop]);

  const reset = useCallback(() => {
    stop();
    setJob(null);
    setError(null);
  }, [stop]);

  useEffect(() => stop, [stop]);

  const running = job !== null && (job.state === "queued" || job.state === "reading");
  return { job, error, running, follow, cancel, reset };
}
