import type { AuroraCue } from "../useStage";
import { createScenePainter, type SceneEvents } from "./painter";

/** The same limits as the aurora's (see `FocusAurora`). */
const LONG_SIDES = [960, 640, 420] as const;
const LATE_FRAMES = 12;
const LATE_MS = 60;
const FRAME_MS = 1000 / 30 - 4;
const MAX_STEP_SECONDS = 0.1;
const PACE = { normal: 1, paused: 0.22 } as const;
const PACE_SECONDS = 0.9;
/** How long a swell of light and a visitor take. */
const SWELL_SECONDS = 5;
const VISITOR_SECONDS = 5.5;
/** A visitor passes on its own after this many seconds, at random. */
const VISITOR_PAUSE = { min: 20, max: 45 } as const;
/** The moment a scene starts at, and stays at without motion. */
const START_SECONDS = 60;

/**
 * Runs a scene on a canvas and calls `onState` once it draws or cannot. It draws only while
 * something moves: not in a hidden tab (the browser stops its frames) and, with the motion off,
 * only when the size changes. Null where the browser has no WebGL.
 */
export function runScene(
  canvas: HTMLCanvasElement,
  scene: string,
  onState: (state: "drawing" | "failed") => void,
) {
  const painter = createScenePainter(canvas, scene);
  if (!painter) {
    return null;
  }
  let ready = false;
  let moving = false;
  let paused = false;
  let pace: number = PACE.normal;
  let seconds = START_SECONDS;
  let swell = 0;
  let visitor = { way: 0, own: 0 };
  let untilVisitor: number = VISITOR_PAUSE.min / 2;
  let last = 0;
  let frame = 0;
  let quality = 0;
  let drawnFrames = 0;
  let drawnMs = 0;

  function draw() {
    const events: SceneEvents = {
      swell: Math.sin(Math.PI * swell) ** 2,
      visitor: [visitor.way, visitor.own],
    };
    painter?.draw(seconds, events);
  }

  function schedule() {
    if (!frame && (!ready || moving)) {
      frame = requestAnimationFrame(onFrame);
    }
  }

  function onFrame(now: number) {
    frame = 0;
    if (!ready) {
      const status = painter?.status();
      if (status === "failed") {
        onState("failed");
        return;
      }
      if (status === "ready") {
        ready = true;
        last = now;
        draw();
        onState("drawing");
      }
      schedule();
      return;
    }
    const passed = now - last;
    if (passed >= FRAME_MS) {
      last = now;
      watchPace(passed);
      advance(Math.min(passed / 1000, MAX_STEP_SECONDS));
      draw();
    }
    schedule();
  }

  /** Moves the clock, the pace and the events on by some seconds. */
  function advance(step: number) {
    const wanted = paused ? PACE.paused : PACE.normal;
    pace += (wanted - pace) * (1 - Math.exp(-step / PACE_SECONDS));
    seconds += step * pace;
    if (swell > 0) {
      const next = swell + step / SWELL_SECONDS;
      swell = next < 1 ? next : 0;
    }
    if (visitor.way > 0) {
      const next = visitor.way + step / VISITOR_SECONDS;
      visitor.way = next < 1 ? next : 0;
    } else {
      untilVisitor -= paused ? 0 : step;
      if (untilVisitor <= 0) {
        sendVisitor();
      }
    }
  }

  function sendVisitor() {
    visitor = { way: 0.001, own: Math.random() };
    untilVisitor = VISITOR_PAUSE.min + (VISITOR_PAUSE.max - VISITOR_PAUSE.min) * Math.random();
  }

  /** Lowers the canvas size when frames keep arriving late; gaps such as a hidden tab don't count. */
  function watchPace(passed: number) {
    const isGap = passed > 1000;
    if (isGap || quality === LONG_SIDES.length - 1) {
      return;
    }
    drawnFrames += 1;
    drawnMs += passed;
    if (drawnFrames === LATE_FRAMES) {
      const isLate = drawnMs / drawnFrames > LATE_MS;
      drawnFrames = 0;
      drawnMs = 0;
      if (isLate) {
        quality += 1;
        resize();
      }
    }
  }

  function resize() {
    const { clientWidth, clientHeight } = canvas;
    const scale = Math.min(1, LONG_SIDES[quality]! / Math.max(1, clientWidth, clientHeight));
    const width = Math.max(1, Math.round(clientWidth * scale));
    const height = Math.max(1, Math.round(clientHeight * scale));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      if (ready) {
        draw();
      }
    }
  }

  resize();
  const sizes = new ResizeObserver(resize);
  sizes.observe(canvas);
  schedule();

  return {
    setPaused(next: boolean) {
      paused = next;
    },
    /** Without motion the picture stays as it is, without anything passing through it. */
    setMoving(next: boolean) {
      moving = next;
      if (!moving) {
        swell = 0;
        visitor.way = 0;
        if (ready) {
          draw();
        }
      }
      schedule();
    },
    /** One at a time: a cue while the same still passes is dropped. */
    play(kind: AuroraCue["kind"]) {
      if (!moving) {
        return;
      }
      if (kind === "surge") {
        swell ||= 0.001;
      } else if (visitor.way === 0) {
        sendVisitor();
      }
    },
    stop() {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      painter.dispose();
    },
  };
}
