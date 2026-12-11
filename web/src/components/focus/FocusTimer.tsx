import { useEffect, useState } from "react";
import { usePreferences } from "../../lib/preferences";
import { Icon } from "../Icon";
import { secondsLeft, type FocusTimerState } from "./focusState";

const clock = (seconds: number) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = String(seconds % 60).padStart(2, "0");
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
};

/**
 * A countdown over the session's length. It starts only when asked, can pause, resume and
 * reset, and says "Time is up" at zero; it plays no sound.
 */
export function FocusTimer({
  minutes,
  value,
  onChange,
}: {
  minutes: number;
  value: FocusTimerState;
  onChange: (next: FocusTimerState) => void;
}) {
  const { copy } = usePreferences();
  const text = copy.focus.timer;
  const [now, setNow] = useState(() => Date.now());
  const isRunning = value.endsAt !== null;
  useEffect(() => {
    if (!isRunning) {
      return;
    }
    const tick = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(tick);
  }, [isRunning]);

  const left = secondsLeft(value, isRunning ? now : 0);
  const isUp = left === 0;
  useEffect(() => {
    // A running timer that reached zero stops, so a reload shows it as finished.
    if (isRunning && isUp) {
      onChange({ remaining: 0, endsAt: null });
    }
  }, [isRunning, isUp, onChange]);

  const full = minutes * 60;
  const hasStarted = isRunning || value.remaining !== full;
  const start = () => {
    const at = Date.now();
    setNow(at);
    onChange({ remaining: value.remaining, endsAt: at + value.remaining * 1000 });
  };
  const pause = () => onChange({ remaining: secondsLeft(value, Date.now()), endsAt: null });
  const reset = () => onChange({ remaining: full, endsAt: null });

  return (
    <section className="focus-timer" aria-labelledby="focus-timer-title">
      <h3 id="focus-timer-title">{text.title}</h3>
      <p className={`focus-clock ${isUp ? "is-up" : ""}`} role="timer" aria-label={text.left}>
        {isUp ? text.timeUp : clock(left)}
      </p>
      <div className="actionsrow">
        {isRunning ? (
          <button type="button" className="btn" onClick={pause}>
            <Icon name="pause" size={14} /> {text.pause}
          </button>
        ) : (
          !isUp && (
            <button type="button" className="btn secondary" onClick={start}>
              <Icon name="play" size={14} /> {hasStarted ? text.resume : text.start}
            </button>
          )
        )}
        {hasStarted && (
          <button type="button" className="btn" onClick={reset}>
            {text.reset}
          </button>
        )}
      </div>
    </section>
  );
}
