import { useEffect, useRef, useState, type CSSProperties } from "react";
import { auroraStops, AURORA_STOPS, type SkillColor } from "@llmon/shared";

/** Soft light needs few pixels: the long side of the canvas, scaled up by the browser. */
const LONG_SIDE = 640;
/** A little under 1/30 s, so a 60 Hz screen draws every second frame. */
const FRAME_MS = 1000 / 30 - 4;
/** Time moves at most this far per frame, so nothing jumps after a hidden tab. */
const MAX_STEP_SECONDS = 0.1;
const FADE_MS = 1600;

const VERTEX = `
attribute vec2 corner;
varying vec2 uv;
void main() {
  uv = corner * 0.5 + 0.5;
  gl_Position = vec4(corner, 0.0, 1.0);
}`;

/*
 * Three curtains of light. Each hangs from a slowly waving lower edge, shines brightest just
 * above it and fades upwards, with fine vertical rays. The goals' colours lie side by side
 * along the curtains and are mixed in OKLab, so they meet without a grey seam.
 */
const FRAGMENT = `
precision highp float;
varying vec2 uv;
uniform float time;
uniform float aspect;
uniform float dark;
uniform float focus;
uniform vec3 stops[${AURORA_STOPS}];

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float noise(vec2 p) {
  vec2 cell = floor(p);
  vec2 f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(
    mix(hash(cell), hash(cell + vec2(1.0, 0.0)), f.x),
    mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

/*
 * Every stop weighs in by its distance: two colours blend widely, many keep their own place
 * (see focus). Opposite hues cancel out halfway, so some of the lost saturation is put back.
 */
vec3 colorAt(float x) {
  float place = clamp(x, 0.0, 1.0) * ${AURORA_STOPS - 1}.0;
  vec3 sum = vec3(0.0);
  float chroma = 0.0;
  float total = 0.0;
  for (int i = 0; i < ${AURORA_STOPS}; i++) {
    float away = place - float(i);
    float weight = exp(-away * away * focus);
    sum += stops[i] * weight;
    chroma += length(stops[i].yz) * weight;
    total += weight;
  }
  vec3 lab = sum / total;
  float lost = chroma / total / max(length(lab.yz), 0.001);
  lab.yz *= clamp(mix(1.0, lost, 0.5), 1.0, 1.5);
  return lab;
}

vec3 toScreen(vec3 lab) {
  float l = lab.x + 0.3963377774 * lab.y + 0.2158037573 * lab.z;
  float m = lab.x - 0.1055613458 * lab.y - 0.0638541728 * lab.z;
  float s = lab.x - 0.0894841775 * lab.y - 1.2914855480 * lab.z;
  l = l * l * l;
  m = m * m * m;
  s = s * s * s;
  vec3 rgb = clamp(vec3(
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
  ), 0.0, 1.0);
  return mix(12.92 * rgb, 1.055 * pow(rgb, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, rgb));
}

void main() {
  float across = uv.x * aspect;
  vec3 light = vec3(0.0);
  float cover = 0.0;
  for (int i = 0; i < 3; i++) {
    float layer = float(i);
    float seed = layer * 17.3 + 4.0;
    float t = time * (0.05 + 0.012 * layer);
    /* The folds: the curtain bends sideways as well as up and down. */
    float fold = noise(vec2(across * 1.3 + seed, t)) - 0.5;
    float ripple = noise(vec2(across * 3.1 - t * 1.4 + seed, t * 1.7 + seed)) - 0.5;
    float edge = 0.66 - 0.23 * layer + 0.42 * fold + 0.12 * ripple;
    float height = uv.y - edge;
    float along = across + 0.5 * fold + 0.16 * ripple + height * 0.12;
    float rays = 0.6 * noise(vec2(along * 11.0 + seed, t * 2.6))
      + 0.4 * noise(vec2(along * 27.0 - seed, t * 3.4));
    float reach = 0.24 + 0.22 * noise(vec2(along * 2.2 + seed, t * 1.3 + 9.0));
    float glow = smoothstep(-0.11, 0.05, height) * exp(-max(height, 0.0) / reach);
    float strength = glow * (0.5 + 0.65 * rays) * (1.0 - 0.17 * layer);

    vec3 lab = colorAt(
      uv.x + 0.26 * fold + 0.1 * ripple + 0.22 * (height - 0.15) + 0.05 * (layer - 1.0)
    );
    /* Small shifts of light and hue keep a single colour alive. */
    float turn = 0.34 * ripple + 0.1 * (layer - 1.0);
    lab.yz = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * lab.yz;
    lab.x += 0.09 * (rays - 0.5) + mix(0.03, 0.02, dark) - 0.1 * clamp(height, 0.0, 0.6);

    float alpha = clamp(strength * mix(0.62, 0.6, dark), 0.0, 1.0);
    light = light * (1.0 - alpha) + toScreen(lab) * alpha;
    cover = cover * (1.0 - alpha) + alpha;
  }
  /* A touch of grain hides the steps between 8-bit shades. */
  light += (hash(gl_FragCoord.xy) - 0.5) / 255.0 * cover;
  gl_FragColor = vec4(clamp(light, 0.0, cover), cover);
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

/**
 * llmon's goal colours are pastel in the dark theme and mid-tones in the light one, too bright
 * for an aurora. The curtains take them darker and a little richer, like light in a night sky;
 * the shader itself stays as in ellma.
 */
const DEPTH = {
  dark: { lightness: 0.62, chroma: 1.35 },
  light: { lightness: 0.66, chroma: 1.3 },
} as const;

/** What the shader needs to know: the stops' colours in this theme, dark or not, and `focus`. */
function readColors(element: HTMLElement, stops: readonly SkillColor[]) {
  const style = getComputedStyle(element);
  element.style.color = "var(--bg)";
  const dark = toLab(style.color)[0] < 0.5 ? 1 : 0;
  const depth = dark ? DEPTH.dark : DEPTH.light;
  const lab = stops.flatMap((color) => {
    element.style.color = colorValue(color);
    const [lightness, a, b] = toLab(style.color);
    return [lightness * depth.lightness, a * depth.chroma, b * depth.chroma];
  });
  element.style.color = "";
  const focus = [0.45, 0.45, 0.8, 1.1][new Set(stops).size - 1] ?? 1.5;
  return [...lab, dark, focus];
}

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
  const dark = gl.getUniformLocation(program, "dark");
  const focus = gl.getUniformLocation(program, "focus");
  const stops = gl.getUniformLocation(program, "stops");
  return {
    draw(seconds: number, colors: readonly number[]) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(time, seconds);
      // Narrow screens keep at least one full fold of the curtain.
      gl.uniform1f(aspect, Math.max(0.9, canvas.width / canvas.height));
      gl.uniform3fv(stops, colors.slice(0, AURORA_STOPS * 3));
      gl.uniform1f(dark, colors[AURORA_STOPS * 3] ?? 0);
      gl.uniform1f(focus, colors[AURORA_STOPS * 3 + 1] ?? 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteBuffer(corners);
      gl.deleteProgram(program);
    },
  };
}

/**
 * Runs the aurora on a canvas. It draws only while something moves: not when paused, not in
 * a hidden tab (the browser stops its frames) and, with reduced motion, only when the
 * colours, the theme or the size change.
 */
function runAurora(canvas: HTMLCanvasElement) {
  const painter = createPainter(canvas);
  if (!painter) {
    return null;
  }
  const stillness = window.matchMedia("(prefers-reduced-motion: reduce)");
  const darkness = window.matchMedia("(prefers-color-scheme: dark)");
  let stops: readonly SkillColor[] = [];
  let from: number[] = [];
  let shown: number[] = [];
  let to: number[] = [];
  let fadeStart = 0;
  let fading = false;
  let paused = false;
  let seconds = 40; // a moment at which the curtains already hang nicely
  let last = 0;
  let frame = 0;

  const draw = () => painter.draw(seconds, shown);

  const schedule = () => {
    if (!frame && (fading || (!paused && !stillness.matches))) {
      frame = requestAnimationFrame(onFrame);
    }
  };

  function onFrame(now: number) {
    frame = 0;
    const passed = now - last;
    if (passed >= FRAME_MS) {
      last = now;
      if (!paused && !stillness.matches) {
        seconds += Math.min(passed / 1000, MAX_STEP_SECONDS);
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

  const recolor = () => {
    const next = readColors(canvas, stops);
    if (next.every((value, index) => value === to[index])) {
      return;
    }
    to = next;
    if (shown.length === 0 || stillness.matches) {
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

  const onStillness = () => {
    if (stillness.matches && fading) {
      fading = false;
      shown = to;
    }
    draw();
    schedule();
  };

  const resize = () => {
    const { clientWidth, clientHeight } = canvas;
    const scale = Math.min(1, LONG_SIDE / Math.max(1, clientWidth, clientHeight));
    const width = Math.max(1, Math.round(clientWidth * scale));
    const height = Math.max(1, Math.round(clientHeight * scale));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      if (shown.length > 0) {
        draw();
      }
    }
  };

  resize();
  const sizes = new ResizeObserver(resize);
  sizes.observe(canvas);
  const theme = new MutationObserver(recolor);
  theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  darkness.addEventListener("change", recolor);
  stillness.addEventListener("change", onStillness);

  return {
    setStops(next: readonly SkillColor[]) {
      stops = next;
      recolor();
    },
    setPaused(next: boolean) {
      paused = next;
      schedule();
    },
    stop() {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      theme.disconnect();
      darkness.removeEventListener("change", recolor);
      stillness.removeEventListener("change", onStillness);
      painter.dispose();
    },
  };
}

/**
 * The background of Focus, ported from ellma: an aurora in the goals' colours. Until it draws, and where
 * the browser cannot draw it, a still gradient in the same colours shows instead.
 */
export function FocusAurora({
  colors,
  paused,
}: {
  colors: readonly SkillColor[];
  paused: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const aurora = useRef<ReturnType<typeof runAurora>>(null);
  const [state, setState] = useState<"starting" | "drawing" | "failed">("starting");
  const key = colors.join(" "); // the list is new on every render
  const stops = auroraStops(colors);
  // The still gradient deepens the colours as well (`--aurora-depth` in app.css).
  const distinct = [...new Set(stops)].map(
    (color) => `color-mix(in oklab, ${colorValue(color)} var(--aurora-depth), black)`,
  );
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
    aurora.current?.setStops(stops);
  }, [key]);

  useEffect(() => {
    aurora.current?.setPaused(paused);
  }, [paused]);

  return (
    <div
      className={`focus-ambient ${state === "drawing" ? "is-drawn" : ""} ${paused ? "is-paused" : ""}`}
      style={{ "--focus-flow": flow } as CSSProperties}
      aria-hidden="true"
    >
      {state !== "failed" && <canvas ref={canvas} />}
    </div>
  );
}
