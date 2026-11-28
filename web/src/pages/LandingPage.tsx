import { useEffect, useRef, useState } from "react";
import { BrandMark, Wordmark } from "../components/BrandMark";
import { Icon } from "../components/Icon";
import { GoalMark } from "../components/learn/GoalTag";
import { ProjectGitHubLink } from "../components/ProjectGitHubLink";
import { SiteFooter } from "../components/SiteFooter";
import { useReducedMotion } from "../lib/motion";
import { usePreferences } from "../lib/preferences";
import { linkHandler } from "../lib/router";

/** The animated product demos from the design kit, with stills for reduced motion. */
function DemoShowcase() {
  const { copy, theme } = usePreferences();
  const text = copy.landing;
  const reduced = useReducedMotion();
  const [selected, setSelected] = useState(0);
  const [paused, setPaused] = useState(reduced);
  useEffect(() => {
    if (reduced) {
      setPaused(true);
    }
  }, [reduced]);
  const demo = text.demos[selected] ?? text.demos[0]!;
  const suffix = theme === "light" ? "-light" : "";
  const still = paused || reduced;
  return (
    <section className="showcase" id="landing-demo" aria-label={text.demosLabel}>
      <div className="llm-stage-card project-preview">
        <div className="llm-stage-head">
          <div className="llm-stage-mark">
            <BrandMark size={57} />
          </div>
          <div>
            <span className="tag accent">
              <i className="dot" />
              {demo.label}
            </span>
            <h2>{demo.title}</h2>
            <p className="meta">{demo.context}</p>
          </div>
        </div>
        <div className="llm-stage-media">
          <img
            width={740}
            height={260}
            src={`/demos/demo-${demo.id}${suffix}.${still ? "png" : "gif"}`}
            alt={demo.alt}
          />
        </div>
      </div>
      <div className="dialogue llm-dialogue">
        <span className="orb">
          <BrandMark size={35} />
        </span>
        <div>
          <p className="said">
            <b>{text.you.toUpperCase()}</b> {demo.question}
          </p>
          <p className="reply">{demo.answer}</p>
        </div>
      </div>
      <div className="llm-demo-controls">
        <div className="chip-list" role="group" aria-label={text.chooseDemo}>
          {text.demos.map((item, index) => (
            <button
              key={item.id}
              className="chip"
              type="button"
              aria-pressed={index === selected}
              onClick={() => setSelected(index)}
            >
              {item.tab}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="icon-btn llm-play"
          title={still ? text.play : text.pause}
          aria-label={still ? text.play : text.pause}
          disabled={reduced}
          onClick={() => setPaused(!paused)}
        >
          <Icon name={still ? "play" : "pause"} size={15} />
        </button>
      </div>
    </section>
  );
}

/** The recordings in public/tour, in the order of the tour copy (`-light` for the light theme). */
const TOUR = ["import", "brief", "plan", "week"] as const;

/** The colours of the three steps: find (secondary), schedule (tertiary), keep (primary). */
const STEP_COLORS = ["sea", "violet", "lime"] as const;

/** One recording of the tour; people who prefer less motion see its still frame. */
function TourShot({ name, alt }: { name: string; alt: string }) {
  const { theme } = usePreferences();
  const file = `/tour/${name}${theme === "light" ? "-light" : ""}`;
  return (
    <figure className="tour-shot">
      <div className="window-bar" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <picture>
        <source media="(prefers-reduced-motion: reduce)" srcSet={`${file}.png`} />
        <img
          src={`${file}.gif`}
          alt={alt}
          width={960}
          height={600}
          loading="lazy"
          decoding="async"
        />
      </picture>
    </figure>
  );
}

export function LandingPage() {
  const { copy, theme, toggleTheme } = usePreferences();
  const text = copy.landing;
  const how = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const showHow = () => {
    how.current?.focus({ preventScroll: true });
    how.current?.scrollIntoView({ behavior: reduced ? "instant" : "smooth" });
  };
  const dark = theme === "dark";
  return (
    <div className="llm-landing">
      <a className="skip" href="#main">
        {copy.common.skipToContent}
      </a>
      <header className="site-head outer">
        <Wordmark href="/" onClick={linkHandler("/")} />
        <div className="tools">
          <ProjectGitHubLink variant="pill" />
          <button type="button" className="pill llm-head-link" onClick={showHow}>
            {text.howItWorks}
          </button>
          <button
            className="icon-btn"
            type="button"
            title={dark ? copy.common.themeToLight : copy.common.themeToDark}
            aria-label={dark ? copy.common.themeToLight : copy.common.themeToDark}
            onClick={toggleTheme}
          >
            <Icon name={dark ? "moon" : "sun"} size={17} />
          </button>
          <a className="pill" href="/login" onClick={linkHandler("/login")}>
            {text.login} <Icon name="arrow" size={14} />
          </a>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        <section className="hero outer">
          <div className="hero-copy">
            <p className="kicker">{text.kicker}</p>
            <h1>
              <span>{text.titleStart}</span>
              <span>
                {text.titleEnd} <em>{text.titleEmphasis}</em>
              </span>
            </h1>
            <p className="lead">{text.lead}</p>
            <p className="llmon-foundation">{text.foundation}</p>
            <a className="tour-link" href="#tour">
              {text.tourLink} <Icon name="arrow" size={15} />
            </a>
            <div className="acts">
              <a
                href="/dashboard"
                className="btn primary large"
                onClick={linkHandler("/dashboard")}
              >
                {text.openWorkspace} <Icon name="arrow" size={17} />
              </a>
              <button type="button" className="btn large" onClick={showHow}>
                {text.howItWorks}
              </button>
            </div>
          </div>
          <DemoShowcase />
        </section>
        <section className="outer how" id="llm-how" tabIndex={-1} ref={how}>
          <h2 className="section-title">{text.howTitle}</h2>
          <ol className="phases">
            {text.steps.map((step, index) => (
              <li key={step.title}>
                <div className="phase-fruit">
                  <GoalMark color={STEP_COLORS[index] ?? "lime"} size={56} />
                </div>
                <h3 className={`step-${index}`}>
                  <b>{index + 1}.</b> {step.title}
                </h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </section>
        <section className="outer tour" id="tour">
          <p className="kicker">{text.tour.eyebrow}</p>
          <h2 className="section-title">{text.tour.title}</h2>
          <p className="section-lead">{text.tour.lead}</p>
          <ol className="tour-list">
            {text.tour.items.map((item, index) => (
              <li key={item.title} className="tour-item">
                <div className="tour-text">
                  <span className={`tour-number step-${index}`}>
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </div>
                <TourShot name={TOUR[index] ?? "import"} alt={item.alt} />
              </li>
            ))}
          </ol>
        </section>
        <section className="outer seed">
          <h2>
            {text.seedTitleStart} <em>{text.seedTitleEmphasis}</em>
          </h2>
          <p>{text.seedText}</p>
          <a className="btn primary large" href="/signup" onClick={linkHandler("/signup")}>
            {text.seedAction} <Icon name="arrow" size={16} />
          </a>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
