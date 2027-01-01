import { useEffect, useRef, useState } from "react";
import { filmOf } from "./films";
import type { FilmTheme } from "./themes";
import type { AuroraCue } from "./useStage";

/** How a cue lightens the film, slowly enough never to flash. */
const SWELLS = {
  surge: { brightness: 1.22, duration: 6000 },
  meteor: { brightness: 1.1, duration: 3500 },
} as const;

/**
 * A place behind Focus and the quiz: a film whose end runs into its start, over its still. It
 * swells with a cue, dims while paused and holds still unless `moving`. The still remains where
 * the film cannot play, and without it a glow in its colours (`app.css`). Give it its name as `key`.
 */
export function FocusFilm({
  name,
  paused,
  moving,
  cue,
}: {
  name: FilmTheme;
  paused: boolean;
  moving: boolean;
  cue: AuroraCue | null;
}) {
  const picture = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [isDrawn, setDrawn] = useState(false);
  const [isPlayable, setPlayable] = useState(true);
  const film = filmOf(name);

  useEffect(() => {
    if (moving) {
      // A browser that refuses to play (to save power, for example) keeps the current picture.
      video.current?.play().catch(() => undefined);
    } else {
      video.current?.pause();
    }
  }, [moving]);

  useEffect(() => {
    if (!cue || !moving) {
      return;
    }
    const { brightness, duration } = SWELLS[cue.kind];
    const swell = picture.current?.animate(
      [
        { filter: "brightness(1)" },
        { filter: `brightness(${brightness})`, offset: 0.35 },
        { filter: "brightness(1)" },
      ],
      { duration, easing: "ease-in-out" },
    );
    return () => swell?.cancel();
  }, [cue, moving]);

  return (
    <div
      className={`focus-ambient scene-${name} ${isDrawn ? "is-drawn" : ""} ${paused ? "is-paused" : ""} ${moving ? "is-moving" : ""}`}
      aria-hidden="true"
    >
      {film && (
        <div className="film" ref={picture}>
          <img src={film.still} alt="" onLoad={() => setDrawn(true)} />
          {isPlayable && (
            <video
              ref={video}
              src={film.video}
              muted
              loop
              playsInline
              disablePictureInPicture
              preload="auto"
              tabIndex={-1}
              onError={() => setPlayable(false)}
            />
          )}
        </div>
      )}
    </div>
  );
}
