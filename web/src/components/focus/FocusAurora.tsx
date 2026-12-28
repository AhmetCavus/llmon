import { useEffect, useRef, useState, type CSSProperties } from "react";
import { auroraStops, AURORA_STOPS, type SkillColor } from "@llmon/shared";
import type { AuroraCue } from "./useStage";

/**
 * The long side of the canvas in pixels, scaled up by the browser. It starts at the first and
 * goes to the next when frames keep arriving late; it never goes back up, so it cannot swing.
 */
const LONG_SIDES = [960, 640, 420] as const;
/** Late: this many frames in a row that took on average longer than this to arrive. */
const LATE_FRAMES = 12;
const LATE_MS = 60;
/** A little under 1/30 s, so a 60 Hz screen draws every second frame. */
const FRAME_MS = 1000 / 30 - 4;
/** Time moves at most this far per frame, so nothing jumps after a hidden tab. */
const MAX_STEP_SECONDS = 0.1;
const FADE_MS = 1600;
/** How fast the curtains flow: normally, while a surge passes and while the timer is paused. */
const PACE = { normal: 1, surge: 1.9, paused: 0.22 } as const;
/** The pace changes over about this many seconds, so it never jerks. */
const PACE_SECONDS = 0.9;
/** How long a surge takes to cross the sky, and a shooting star to burn out. */
const SURGE_SECONDS = 4.5;
const METEOR_SECONDS = 1.1;
/** A shooting star passes on its own after this many seconds, at random. */
const METEOR_PAUSE = { min: 14, max: 34 } as const;

const VERTEX = `
attribute vec2 corner;
varying vec2 uv;
void main() {
  uv = corner * 0.5 + 0.5;
  gl_Position = vec4(corner, 0.0, 1.0);
}`;

/*
 * The curtains are marched: the view ray of each pixel climbs through the height of the aurora
 * and adds up the light of `curtain`, a pattern of thin folded bands on the ground plan that is
 * the same at every height. The vertical rays, the folds and the perspective follow from that.
 * Light adds up in linear colour and is mapped to the screen at the end, so folds glow.
 */
const FRAGMENT = `
precision highp float;
varying vec2 uv;
uniform float time;
uniform float aspect;
uniform float focus;
/* 0 to 1 while a surge crosses the sky from left to right, else 0. */
uniform float surge;
/* A shooting star: where it starts, how far it leans, and 0 to 1 while it burns, else 0. */
uniform vec4 meteor;
uniform vec3 stops[${AURORA_STOPS}];

const int STEPS = 40;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float noise(vec2 p) {
  vec2 cell = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(cell), hash(cell + vec2(1.0, 0.0)), f.x),
    mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

/* Every stop weighs in by its distance, so several goals blend into each other (see focus). */
vec3 colorAt(float x) {
  float place = clamp(x, 0.0, 1.0) * ${AURORA_STOPS - 1}.0;
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < ${AURORA_STOPS}; i++) {
    float away = place - float(i);
    float weight = exp(-away * away * focus);
    sum += stops[i] * weight;
    total += weight;
  }
  return sum / total;
}

vec3 toLinear(vec3 lab) {
  float l = lab.x + 0.3963377774 * lab.y + 0.2158037573 * lab.z;
  float m = lab.x - 0.1055613458 * lab.y - 0.0638541728 * lab.z;
  float s = lab.x - 0.0894841775 * lab.y - 1.2914855480 * lab.z;
  l = l * l * l;
  m = m * m * m;
  s = s * s * s;
  return max(vec3(
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
  ), 0.0);
}

/* The hue turned by an angle: with height, the light changes into a neighbouring colour. */
vec3 turned(vec3 lab, float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return vec3(lab.x, c * lab.y - s * lab.z, s * lab.y + c * lab.z);
}

/* How bright the curtains are above a point of the ground plan. */
float curtain(vec2 p, float t) {
  vec2 bend = vec2(
    noise(p * 0.55 + vec2(t * 0.5, 3.1)),
    noise(p * 0.55 + vec2(7.7, -t * 0.4))
  ) - 0.5;
  vec2 q = p + 2.3 * bend;
  q += 0.45 * (vec2(noise(q * 1.7 - t * 0.7), noise(q * 1.7 + 11.0 + t * 0.6)) - 0.5);
  /* The bands run where a slow wave crosses zero: across the view, folded by the bends. */
  float wave = sin(q.y * 1.75 + 0.5 * q.x + t * 0.35);
  float band = exp(-abs(wave) * 8.0) + 0.07 * exp(-abs(wave) * 1.8);
  /* Fine rays along the band, and slow patches where it brightens and dies down. */
  float rays = 0.35 + 1.3 * noise(vec2(q.x * 9.0 + t * 1.6, q.y * 2.0)) * noise(vec2(q.x * 26.0 - t * 2.2, 5.0));
  float patches = smoothstep(0.18, 0.75, noise(p * 0.42 + vec2(-t * 0.45, t * 0.2)));
  /* Waves of light that run along the bands. */
  float run = 0.5 + 0.5 * sin(q.x * 1.5 + 0.6 * q.y - t * 3.4);
  float runs = 0.72 + 1.15 * run * run * run * run;
  return band * rays * runs * (0.14 + 1.3 * patches);
}

/* Small steady stars; a few of them twinkle slowly. */
float star(vec2 p) {
  vec2 cell = floor(p);
  float pick = hash(cell);
  vec2 centre = 0.25 + 0.5 * vec2(hash(cell + 17.0), hash(cell + 31.0));
  float size = 0.05 + 0.07 * hash(cell + 47.0);
  float twinkle = 0.75 + 0.25 * sin(time * (0.4 + pick) + pick * 400.0);
  return step(0.93, pick) * smoothstep(size, 0.0, length(fract(p) - centre)) * twinkle;
}

/* A bright head with a tail that thins out behind it. */
float shootingStar(vec2 p) {
  vec2 way = normalize(vec2(meteor.z, -0.42));
  vec2 from = p - vec2(meteor.x * aspect, meteor.y);
  float along = dot(from, way) - meteor.w * 0.95;
  float beside = abs(dot(from, vec2(-way.y, way.x)));
  float tail = smoothstep(-0.42, 0.0, along) * step(along, 0.0);
  float width = 0.0012 + 0.0034 * tail;
  float line = tail * tail * smoothstep(width, 0.0, beside);
  float head = exp(-dot(vec2(along, beside), vec2(along, beside)) * 26000.0);
  return (line + 1.4 * head) * sin(3.1416 * meteor.w);
}

void main() {
  float t = time * 0.3;
  vec3 ray = normalize(vec3((uv.x - 0.5) * aspect * 1.15, 0.2 + uv.y * 0.95, 1.0));
  vec3 base = colorAt(uv.x);
  /* Warm hues turn towards violet the short way, all others up through blue. */
  float warm = smoothstep(0.3, 0.6, dot(normalize(base.yz + 1e-4), vec2(0.866, 0.5)));
  float turn = mix(1.25, -1.25, warm);

  vec3 light = vec3(0.0);
  float jitter = hash(gl_FragCoord.xy);
  for (int i = 0; i < STEPS; i++) {
    float rise = (float(i) + jitter) / float(STEPS);
    rise *= rise;
    vec2 ground = ray.xz / ray.y * (1.0 + 1.15 * rise);
    float far = exp(-0.056 * dot(ground, ground));
    /* A sharp lower edge, then a long fade. */
    float fade = smoothstep(0.0, 0.035, rise) * exp(-3.6 * rise);
    float glow = curtain(ground + vec2(t * 0.25, 0.0), t) * fade * far;
    /* Squared steps lie closer together at the lower edge; each counts for its length. */
    float span = 2.0 * sqrt(rise) / float(STEPS);
    vec3 lab = turned(base, turn * smoothstep(0.02, 0.6, rise));
    light += toLinear(lab) * glow * span;
  }
  /* A surge lifts the light where it passes; it takes seconds, so nothing flashes. */
  float away = (uv.x - (surge * 1.7 - 0.35)) * 3.2;
  light *= 8.5 * (1.0 + 1.5 * exp(-away * away) * step(0.0001, surge));

  vec3 sky = mix(vec3(0.0045, 0.006, 0.013), vec3(0.0015, 0.002, 0.006), uv.y);
  sky += 0.012 * toLinear(base) * (1.0 - uv.y);
  float stars = star(vec2(uv.x * aspect, uv.y) * 46.0) + 0.6 * star(vec2(uv.x * aspect, uv.y) * 83.0 + 9.0);
  sky += vec3(0.55, 0.6, 0.7) * stars * exp(-6.0 * dot(light, vec3(0.3333)));

  if (meteor.w > 0.0) {
    sky += vec3(0.85, 0.92, 1.0) * shootingStar(vec2(uv.x * aspect, uv.y));
  }

  vec3 rgb = 1.0 - exp(-(sky + light));
  rgb = mix(12.92 * rgb, 1.055 * pow(rgb, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, rgb));
  /* A touch of grain hides the steps between 8-bit shades. */
  gl_FragColor = vec4(rgb + (hash(gl_FragCoord.xy + 0.5) - 0.5) / 255.0, 1.0);
}`;

function colorValue(color: SkillColor): string {
  return `var(--goal-${color})`;
}

/** The browser's "rgb(r, g, b)" as OKLab. */
function toLab(rgb: string): [number, number, number] {
  const [r = 0, g = 0, b = 0] = (rgb.match(/[\d.]+/g) ?? []).map((part) => {
    const value = Number(part) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** The light has the goal's hue; its brightness is the curtain's, and grey goals get some colour. */
const LIGHT = { lightness: 0.72, chroma: { min: 0.11, max: 0.19, gain: 1.35 } } as const;

/** What the shader needs to know: the stops' colours, and `focus`, how narrowly each shows. */
function readColors(element: HTMLElement, stops: readonly SkillColor[]) {
  const style = getComputedStyle(element);
  const lab = stops.flatMap((color) => {
    element.style.color = colorValue(color);
    const [, a, b] = toLab(style.color);
    const chroma = Math.max(Math.hypot(a, b), 0.001);
    const { min, max, gain } = LIGHT.chroma;
    const scale = Math.min(max, Math.max(min, chroma * gain)) / chroma;
    return [LIGHT.lightness, a * scale, b * scale];
  });
  element.style.color = "";
  const focus = [0.45, 0.45, 0.8, 1.1][new Set(stops).size - 1] ?? 1.5;
  return [...lab, focus];
}

/** What passes over the sky: see the shader's `surge` and `meteor`. */
type SkyEvents = { surge: number; meteor: [x: number, y: number, lean: number, burnt: number] };

/** Compiles the shader and returns how to draw it, or null where the browser cannot. */
function createPainter(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", {
    antialias: false,
    depth: false,
    failIfMajorPerformanceCaveat: true,
    powerPreference: "low-power",
  });
  const program = gl?.createProgram();
  if (!gl || !program) {
    return null;
  }
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) {
      return null;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    return null;
  }
  gl.useProgram(program);
  const corners = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const time = gl.getUniformLocation(program, "time");
  const aspect = gl.getUniformLocation(program, "aspect");
  const focus = gl.getUniformLocation(program, "focus");
  const stops = gl.getUniformLocation(program, "stops");
  const surge = gl.getUniformLocation(program, "surge");
  const meteor = gl.getUniformLocation(program, "meteor");
  return {
    draw(seconds: number, colors: readonly number[], events: SkyEvents) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(time, seconds);
      // Narrow screens keep at least one full fold of the curtain.
      gl.uniform1f(aspect, Math.max(0.9, canvas.width / canvas.height));
      gl.uniform3fv(stops, colors.slice(0, AURORA_STOPS * 3));
      gl.uniform1f(focus, colors[AURORA_STOPS * 3] ?? 1);
      gl.uniform1f(surge, events.surge);
      gl.uniform4f(meteor, ...events.meteor);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteBuffer(corners);
      gl.deleteProgram(program);
    },
  };
}

/**
 * Runs the aurora on a canvas. It draws only while something moves: not in a hidden tab (the
 * browser stops its frames) and, with the motion off, only when the colours, the theme or the
 * size change.
 */
function runAurora(canvas: HTMLCanvasElement) {
  const painter = createPainter(canvas);
  if (!painter) {
    return null;
  }
  let stops: readonly SkillColor[] = [];
  let from: number[] = [];
  let shown: number[] = [];
  let to: number[] = [];
  let fadeStart = 0;
  let fading = false;
  let paused = false;
  let moving = false;
  let pace: number = PACE.normal;
  let seconds = 14; // a moment at which the curtains already hang nicely
  const events: SkyEvents = { surge: 0, meteor: [0, 0, 0, 0] };
  let untilMeteor: number = METEOR_PAUSE.min / 2;
  let last = 0;
  let frame = 0;
  let quality = 0;
  let drawnFrames = 0;
  let drawnMs = 0;

  const draw = () => painter.draw(seconds, shown, events);

  const schedule = () => {
    if (!frame && (fading || moving)) {
      frame = requestAnimationFrame(onFrame);
    }
  };

  function onFrame(now: number) {
    frame = 0;
    const passed = now - last;
    if (passed >= FRAME_MS) {
      last = now;
      watchPace(passed);
      if (moving) {
        advance(Math.min(passed / 1000, MAX_STEP_SECONDS));
      }
      if (fading) {
        const progress = Math.min(1, Math.max(0, (now - fadeStart) / FADE_MS));
        const eased = progress * progress * (3 - 2 * progress);
        shown = to.map((value, index) => (from[index] ?? value) * (1 - eased) + value * eased);
        fading = progress < 1;
      }
      draw();
    }
    schedule();
  }

  /** Moves the clock, the pace and what passes over the sky on by some seconds. */
  function advance(step: number) {
    const wanted = events.surge > 0 ? PACE.surge : paused ? PACE.paused : PACE.normal;
    pace += (wanted - pace) * (1 - Math.exp(-step / PACE_SECONDS));
    seconds += step * pace;
    if (events.surge > 0) {
      const next = events.surge + step / SURGE_SECONDS;
      events.surge = next < 1 ? next : 0;
    }
    if (events.meteor[3] > 0) {
      const next = events.meteor[3] + step / METEOR_SECONDS;
      events.meteor[3] = next < 1 ? next : 0;
    } else {
      untilMeteor -= paused ? 0 : step;
      if (untilMeteor <= 0) {
        sendMeteor();
      }
    }
  }

  /** Starts anywhere above the lower edge, since panels cover much of the sky, and falls inwards. */
  function sendMeteor() {
    const x = 0.12 + 0.76 * Math.random();
    const lean = (x < 0.5 ? 1 : -1) * (0.6 + 0.6 * Math.random());
    events.meteor = [x, 0.42 + 0.5 * Math.random(), lean, 0.001];
    untilMeteor = METEOR_PAUSE.min + (METEOR_PAUSE.max - METEOR_PAUSE.min) * Math.random();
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

  const recolor = () => {
    const next = readColors(canvas, stops);
    if (next.every((value, index) => value === to[index])) {
      return;
    }
    to = next;
    if (shown.length === 0 || !moving) {
      shown = next;
      fading = false;
      draw();
    } else {
      from = shown;
      fadeStart = performance.now();
      fading = true;
    }
    schedule();
  };

  function resize() {
    const { clientWidth, clientHeight } = canvas;
    const scale = Math.min(1, LONG_SIDES[quality]! / Math.max(1, clientWidth, clientHeight));
    const width = Math.max(1, Math.round(clientWidth * scale));
    const height = Math.max(1, Math.round(clientHeight * scale));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      if (shown.length > 0) {
        draw();
      }
    }
  }

  resize();
  const sizes = new ResizeObserver(resize);
  sizes.observe(canvas);
  const theme = new MutationObserver(recolor);
  theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });

  return {
    setStops(next: readonly SkillColor[]) {
      stops = next;
      recolor();
    },
    setPaused(next: boolean) {
      paused = next;
    },
    /** Without motion the picture stays as it is, without anything passing over it. */
    setMoving(next: boolean) {
      moving = next;
      if (!moving) {
        events.surge = 0;
        events.meteor[3] = 0;
        if (fading) {
          fading = false;
          shown = to;
        }
        if (shown.length > 0) {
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
        events.surge ||= 0.001;
      } else if (events.meteor[3] === 0) {
        sendMeteor();
      }
    },
    stop() {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      theme.disconnect();
      painter.dispose();
    },
  };
}

/**
 * The background of Focus: an aurora in the goals' colours over a night sky, for the dark theme
 * (`useDarkStage`). It answers `cue` and holds still unless `moving` (see `useStage`). Until it
 * draws, and where the browser cannot draw it, a night sky with a drifting glow in the same
 * colours shows instead.
 */
export function FocusAurora({
  colors,
  paused = false,
  moving,
  cue,
}: {
  colors: readonly SkillColor[];
  paused?: boolean;
  moving: boolean;
  cue: AuroraCue | null;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const aurora = useRef<ReturnType<typeof runAurora>>(null);
  const [state, setState] = useState<"starting" | "drawing" | "failed">("starting");
  const key = colors.join(" "); // the list is new on every render
  const stops = auroraStops(colors);
  const distinct = [...new Set(stops)].map(colorValue);
  const flow = (distinct.length > 1 ? distinct : [...distinct, ...distinct]).join(", ");

  useEffect(() => {
    const element = canvas.current;
    if (!element) {
      return;
    }
    const running = runAurora(element);
    aurora.current = running;
    setState(running ? "drawing" : "failed");
    const onLost = () => setState("failed");
    element.addEventListener("webglcontextlost", onLost);
    return () => {
      element.removeEventListener("webglcontextlost", onLost);
      running?.stop();
      aurora.current = null;
    };
  }, []);

  useEffect(() => {
    if (state === "failed") {
      aurora.current?.stop();
      aurora.current = null;
    }
  }, [state]);

  useEffect(() => {
    aurora.current?.setMoving(moving);
  }, [moving]);

  useEffect(() => {
    aurora.current?.setStops(stops);
  }, [key]);

  useEffect(() => {
    aurora.current?.setPaused(paused);
  }, [paused]);

  useEffect(() => {
    if (cue) {
      aurora.current?.play(cue.kind);
    }
  }, [cue]);

  return (
    <div
      className={`focus-ambient ${state === "drawing" ? "is-drawn" : ""} ${paused ? "is-paused" : ""} ${moving ? "is-moving" : ""}`}
      style={{ "--focus-flow": flow } as CSSProperties}
      aria-hidden="true"
    >
      {state !== "failed" && <canvas ref={canvas} />}
    </div>
  );
}
