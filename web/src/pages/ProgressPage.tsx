import { useEffect, useState } from "react";
import {
  historyOrder,
  periodDays,
  periodOf,
  progressBuckets,
  progressSummary,
  shiftPeriod,
  timeBySkill,
  type Progress,
  type ProgressPeriod,
  type ProgressUnit,
  type Session,
} from "@llmon/shared";
import { Icon } from "../components/Icon";
import { GoalTag, goalClass } from "../components/learn/GoalTag";
import { EvidenceForm } from "../components/plan/EvidenceForm";
import { useAssistantPage } from "../lib/assistant";
import { useLearning } from "../lib/learning";
import { dayLabel, dayNumber, dayShort, durationText, weekRange } from "../lib/plan";
import { usePreferences } from "../lib/preferences";
import { linkHandler } from "../lib/router";

const UNITS: ProgressUnit[] = ["week", "month"];

function periodLabel(locale: string, period: ProgressPeriod): string {
  if (period.unit === "week") {
    return weekRange(locale, periodDays(period));
  }
  return new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${period.from}T12:00:00Z`));
}

/**
 * Progress from the design kit: one week or month at a time, its learning time, sessions
 * completed and skills practised, completed against planned minutes, time by skill and the
 * session history with each completed session's evidence. Past periods are read-only apart
 * from evidence; changing a session stays with the Education Plan.
 */
export function ProgressPage() {
  const { copy, locale } = usePreferences();
  const { session: auth, skills, sessions: weekSessions, today, week, failure } = useLearning();
  const text = copy.views.progress;
  const [unit, setUnit] = useState<ProgressUnit>("week");
  const [from, setFrom] = useState(() => periodOf("week", today).from);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [error, setError] = useState("");
  const current = periodOf(unit, today);
  const period = periodOf(unit, from);
  const atCurrent = from >= current.from;

  useAssistantPage({ services: {}, period: { unit, from } });

  // Changes in the Education Plan (this week's sessions) show up here too.
  useEffect(() => {
    let active = true;
    setError("");
    auth.api
      .progress(unit, from, today)
      .then((answer) => active && setProgress(answer))
      .catch((failed) => active && setError(failure(failed)));
    return () => {
      active = false;
    };
  }, [auth, unit, from, today, weekSessions, failure]);

  const shown =
    progress && progress.period.unit === unit && progress.period.from === from ? progress : null;
  const sessions = shown?.sessions ?? [];
  const summary = progressSummary(sessions);
  const buckets = progressBuckets(period, sessions);
  const ranked = timeBySkill(sessions);
  const history = historyOrder(sessions);
  const skillOf = (id: string) => skills.find((skill) => skill.id === id);
  const max = Math.max(1, ...buckets.map((bucket) => bucket.planned));
  const percent = (value: number) => `${Math.round((100 * value) / max)}%`;

  const choose = (next: ProgressUnit) => {
    setUnit(next);
    setFrom(periodOf(next, today).from);
  };
  const shift = (step: number) => {
    const next = shiftPeriod(unit, from, step).from;
    setFrom(next > current.from ? current.from : next);
  };
  const replace = (saved: Session) =>
    setProgress((before) =>
      before
        ? {
            ...before,
            sessions: before.sessions.map((entry) => (entry.id === saved.id ? saved : entry)),
          }
        : before,
    );
  const bucketLabel = (bucket: { from: string; to: string }) =>
    unit === "week"
      ? dayShort(locale, bucket.from)
      : bucket.from === bucket.to
        ? String(dayNumber(bucket.from))
        : `${dayNumber(bucket.from)}–${dayNumber(bucket.to)}`;

  return (
    <>
      <div className="work-head">
        <div>
          <h1>{text.title}</h1>
          <p>{text.lead}</p>
        </div>
      </div>
      <div className="det-control">
        <div className="det-buttons" role="group" aria-label={text.range}>
          {UNITS.map((entry) => (
            <button
              key={entry}
              type="button"
              className="chip"
              aria-pressed={unit === entry}
              onClick={() => choose(entry)}
            >
              {text[entry]}
            </button>
          ))}
        </div>
        <div className="det-nav">
          <button
            type="button"
            className="icon-btn"
            aria-label={text.previous(unit)}
            title={text.previous(unit)}
            onClick={() => shift(-1)}
          >
            <Icon name="back" size={15} />
          </button>
          <span aria-live="polite">{periodLabel(locale, period)}</span>
          <button
            type="button"
            className="icon-btn"
            aria-label={text.next(unit)}
            title={text.next(unit)}
            disabled={atCurrent}
            onClick={() => shift(1)}
          >
            <Icon name="next" size={15} />
          </button>
        </div>
      </div>
      {error && (
        <p className="alert error" role="alert">
          {error}
        </p>
      )}
      <div className="stats det-stats">
        <div className="stat">
          <span>{text.learningTime}</span>
          <strong>{durationText(copy, summary.completedMinutes)}</strong>
          <small>{text.ofPlanned(durationText(copy, summary.plannedMinutes))}</small>
        </div>
        <div className="stat">
          <span>{text.sessionsCompleted}</span>
          <strong>
            {summary.completed} / {summary.total}
          </strong>
          <small>{text.inPeriod(unit)}</small>
        </div>
        <div className="stat">
          <span>{text.skillsPractised}</span>
          <strong>{summary.skillsPractised}</strong>
          <small>{text.withCompleted}</small>
        </div>
      </div>
      <div className="split det-summary">
        <section className="surface det-panel" aria-labelledby="progress-chart">
          <div className="part">
            <h2 id="progress-chart">{text.chartTitle(unit)}</h2>
          </div>
          <div className="det-chart" role="list" aria-label={text.chartLabel}>
            {buckets.map((bucket) => {
              const label = bucketLabel(bucket);
              return (
                <div
                  className="det-bin"
                  role="listitem"
                  key={bucket.from}
                  aria-label={text.bar(
                    unit === "week" ? dayLabel(locale, bucket.from) : label,
                    bucket.completed,
                    bucket.planned,
                  )}
                >
                  <div aria-hidden="true" className="det-track">
                    {bucket.planned > 0 && (
                      <i className="det-planned" style={{ height: percent(bucket.planned) }} />
                    )}
                    {bucket.completed > 0 && (
                      <i className="det-completed" style={{ height: percent(bucket.completed) }} />
                    )}
                  </div>
                  <strong aria-hidden="true">{bucket.completed}m</strong>
                  <small aria-hidden="true">{label}</small>
                </div>
              );
            })}
          </div>
          <div className="det-legend" aria-hidden="true">
            <span>
              <i />
              {text.completed}
            </span>
            <span>
              <i />
              {text.planned}
            </span>
          </div>
        </section>
        <section className="surface det-panel" aria-labelledby="progress-skills">
          <div className="part">
            <h2 id="progress-skills">{text.bySkill}</h2>
          </div>
          {ranked.length > 0 ? (
            <ul className="det-focus">
              {ranked.map((entry) => {
                const skill = skillOf(entry.skillId);
                return (
                  <li key={entry.skillId} className={goalClass(skill?.color)}>
                    <div>
                      <strong>{skill?.name}</strong>
                      <span>
                        {durationText(copy, entry.minutes)} · {Math.round(entry.share * 100)} %
                      </span>
                    </div>
                    <div className="det-line" aria-hidden="true">
                      <i style={{ width: `${entry.share * 100}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="meta det-empty">{text.noTime}</p>
          )}
        </section>
      </div>
      <section className="surface det-panel" aria-labelledby="progress-history">
        <div className="part">
          <h2 id="progress-history">{text.history}</h2>
        </div>
        {!shown && !error ? (
          <p className="meta det-empty">{text.loading}</p>
        ) : history.length === 0 ? (
          <p className="meta det-empty">{text.noSessions}</p>
        ) : (
          history.map((entry) => {
            const skill = skillOf(entry.skillId);
            const href = week.includes(entry.date)
              ? `/education?${new URLSearchParams({ session: entry.id })}`
              : "/education";
            return (
              <details className="det-session" key={entry.id}>
                <summary>
                  <span className="det-row-title">
                    <b>{entry.title}</b>
                    <small>
                      {skill && <GoalTag name={skill.name} color={skill.color} />}{" "}
                      {dayLabel(locale, entry.date)} · {entry.start}
                    </small>
                  </span>
                  <span className={`det-state ${entry.done ? "complete" : ""}`}>
                    {entry.done ? text.completed : text.scheduled}
                  </span>
                  <strong className="det-length">{durationText(copy, entry.minutes)}</strong>
                  <span className="det-down" aria-hidden="true" />
                </summary>
                <div className="det-session-inner">
                  {entry.done ? (
                    <EvidenceForm session={entry} onSaved={replace} />
                  ) : (
                    <>
                      <p>{text.openHint}</p>
                      <a className="btn" href={href} onClick={linkHandler(href)}>
                        {week.includes(entry.date) ? text.openSession : text.emptyAction}{" "}
                        <Icon name="next" size={14} />
                      </a>
                    </>
                  )}
                </div>
              </details>
            );
          })
        )}
      </section>
    </>
  );
}
