import {
  between,
  chain,
  chirp,
  filter,
  gain,
  LENGTH,
  noise,
  painted,
  pan,
  ping,
  RATE,
  space,
  sway,
  type Dot,
  type Scene,
} from "./nodes";

/** Calls `call` again and again with pauses between the two lengths; it gets the time. */
function nowAndThen(first: number, low: number, high: number, call: (at: number) => void) {
  for (let at = first; at < LENGTH; at += between(low, high)) {
    call(at);
  }
}

/** A place in the open: what is connected to it is heard directly and as an echo. */
function place(
  context: OfflineAudioContext,
  out: AudioNode,
  air: AudioNode,
  side: number,
  near: number,
  far: number,
): AudioNode {
  const spot = pan(context, side);
  chain(spot, gain(context, near), out);
  chain(spot, gain(context, far), air);
  return spot;
}

/** A soft, very short tone: animals such as crickets and frogs call in rows of them. */
function pulse(
  dot: Dot,
  at: number,
  seconds: number,
  pitch: number,
  loudness: number,
  side: number,
) {
  const start = Math.floor(at * RATE);
  const length = RATE * seconds;
  for (let index = 0; index < length; index += 1) {
    const swell = Math.sin((Math.PI * index) / length) ** 2;
    dot(start + index, loudness * swell * Math.sin((2 * Math.PI * pitch * index) / RATE), side);
  }
}

/** Burnt wood snapping: a burst of noise, shorter and brighter the smaller it is. */
function snap(dot: Dot, at: number, size: number, side: number) {
  const start = Math.floor(at * RATE);
  const fade = RATE * (0.0012 + size * 0.006);
  let low = 0;
  for (let index = 0; index < fade * 6; index += 1) {
    low += (Math.random() * 2 - 1 - low) * (0.75 - size * 0.4);
    dot(start + index, low * Math.exp(-index / fade) * (0.25 + size), side);
  }
}

/** A campfire: the breath of the flames, glowing hiss, and wood that crackles in flurries. */
export const campfire: Scene = (context, out) => {
  const flames = gain(context, 0.55);
  chain(noise(context, "brown"), filter(context, "lowpass", 300), flames, out);
  // Several unrelated speeds make the flicker irregular.
  sway(context, flames.gain, 0.37, 0.1);
  sway(context, flames.gain, 1.3, 0.13);
  sway(context, flames.gain, 7.7, 0.16);
  const hiss = gain(context, 0.016);
  chain(noise(context, "white"), filter(context, "bandpass", 3800, 0.5), hiss, out);
  sway(context, hiss.gain, 5.3, 0.006);
  const wood = painted(context, (dot) => {
    for (let count = 0; count < LENGTH * 7; count += 1) {
      snap(dot, between(0, LENGTH), 0.35 * Math.random() ** 2, between(0.3, 0.7));
    }
    nowAndThen(between(0.5, 2), 1.5, 6, (at) => {
      const side = between(0.25, 0.75);
      const snaps = between(4, 16);
      for (let count = 0; count < snaps; count += 1) {
        snap(dot, at + Math.random() ** 2 * 0.9, 0.7 * Math.random() ** 1.5, side);
      }
    });
    nowAndThen(between(3, 8), 7, 16, (at) => {
      const side = between(0.35, 0.65);
      snap(dot, at, 0.9, side);
      ping(dot, at, between(110, 190), 0.02, 0.4, side);
    });
  });
  wood.connect(out);
};

/** Warm rain on a roof of leaves, far thunder, and the frogs and birds that call through it. */
export const monsoon: Scene = (context, out) => {
  const canopy = gain(context, 0.3);
  const leaves = filter(context, "lowpass", 2600, 0.4);
  chain(noise(context, "white"), filter(context, "highpass", 350), leaves, canopy, out);
  sway(context, canopy.gain, 21, 0.09);
  sway(context, leaves.frequency, 13, 700);
  chain(noise(context, "brown"), filter(context, "lowpass", 260), gain(context, 0.5), out);
  const drops = painted(context, (dot) => {
    for (let count = 0; count < LENGTH * 26; count += 1) {
      const loudness = 0.22 * Math.random() ** 3;
      ping(dot, between(0, LENGTH), between(500, 2200), 0.009, loudness, Math.random());
    }
  });
  drops.connect(out);

  const thunder = gain(context, 0);
  chain(noise(context, "brown"), filter(context, "lowpass", 95), thunder, out);
  nowAndThen(between(9, 15), 24, 32, (at) => {
    thunder.gain.setTargetAtTime(1.5, at, 0.7);
    thunder.gain.setTargetAtTime(0.6, at + 2, 0.4);
    thunder.gain.setTargetAtTime(1.1, at + 3, 0.5);
    thunder.gain.setTargetAtTime(0, at + 4.4, 1.6);
  });

  const air = space(context, 2.4);
  chain(air, gain(context, 0.2), out);
  // Frogs answer each other: every croak is a row of quick pulses.
  const frogs = painted(context, (dot) => {
    for (const [side, pitch, loudness] of [
      [0.2, 540, 0.3],
      [0.75, 690, 0.22],
      [0.92, 430, 0.17],
    ] as const) {
      nowAndThen(between(1, 7), 4, 11, (at) => {
        const croaks = Math.round(between(2, 5));
        for (let count = 0; count < croaks * 9; count += 1) {
          const time = at + Math.floor(count / 9) * 0.42 + (count % 9) * 0.022;
          const height = pitch * (1 + (count % 9) * 0.018);
          pulse(dot, time, 0.02, height, loudness, side);
          pulse(dot, time, 0.02, height * 3, loudness * 0.25, side);
        }
      });
    }
  });
  frogs.connect(out);
  chain(frogs, gain(context, 0.8), air);
  // A bird of the forest: slow whistles that climb.
  const bird = place(context, out, air, -0.25, 0.16, 0.7);
  nowAndThen(between(4, 9), 11, 19, (at) => {
    const pitch = between(1250, 1500);
    for (let count = 0; count < 4; count += 1) {
      const height = pitch * (1 + count * 0.09);
      chirp(context, bird, at + count * 0.55, 0.36, [height, height * 1.22, height * 1.3], 0.8);
    }
  });
  // Another one far away, with two hollow notes.
  const dove = place(context, out, air, 0.4, 0.14, 0.6);
  nowAndThen(between(8, 14), 13, 21, (at) => {
    chirp(context, dove, at, 0.3, [560, 610, 590], 0.9);
    chirp(context, dove, at + 0.45, 0.7, [600, 520, 480], 1);
  });
};

/** One cricket: chirps of a few pulses in an even rhythm that rests now and then. */
function cricket(dot: Dot, pitch: number, every: number, loudness: number, side: number) {
  let at = between(0, 2);
  while (at < LENGTH) {
    const rest = at + between(6, 15);
    for (; at < rest; at += every * between(0.97, 1.03)) {
      for (let count = 0; count < 3; count += 1) {
        pulse(dot, at + count * 0.032, 0.02, pitch, loudness, side);
      }
    }
    at += between(0.8, 3);
  }
}

/** A warm night: crickets near and far, a breath of wind and an owl in the distance. */
export const summerNight: Scene = (context, out) => {
  const wind = gain(context, 0.2);
  chain(noise(context, "brown"), filter(context, "lowpass", 380), wind, out);
  sway(context, wind.gain, 17, 0.09);
  // The many crickets of the meadow melt into one soft shimmer.
  const meadow = gain(context, 0.03);
  chain(noise(context, "white"), filter(context, "bandpass", 4300, 14), meadow, out);
  sway(context, meadow.gain, 0.061, 0.012);
  sway(context, meadow.gain, 11, 0.01);
  const crickets = painted(context, (dot) => {
    cricket(dot, 4150, 0.52, 0.05, 0.25);
    cricket(dot, 4480, 0.61, 0.032, 0.8);
    cricket(dot, 3870, 0.71, 0.02, 0.55);
    cricket(dot, 4700, 0.47, 0.012, 0.05);
  });
  chain(crickets, filter(context, "lowpass", 6500), out);
  const air = space(context, 3);
  chain(air, gain(context, 0.25), out);
  const owl = place(context, out, air, 0.45, 0.08, 0.4);
  nowAndThen(between(5, 10), 15, 24, (at) => {
    chirp(context, owl, at, 0.55, [370, 395, 380], 0.9);
    chirp(context, owl, at + 1.15, 0.18, [365, 380, 370], 0.6);
    chirp(context, owl, at + 1.45, 1.1, [375, 400, 392, 360], 1);
  });
};

/** The notes of the aurora: open fifths without a third, so it never turns glad or sad. */
const SKY = [146.83, 220, 293.66, 440, 659.26] as const;
const GLINTS = [1174.66, 1318.51, 1760, 1975.53, 2349.32] as const;

/** Light heard as sound: slow veils of tones, a drifting shimmer and glints like ice. */
export const aurora: Scene = (context, out) => {
  const sky = space(context, 5);
  chain(sky, gain(context, 0.2), out);
  SKY.forEach((pitch, voice) => {
    const veil = gain(context, 0.09 / (1 + voice * 0.4));
    const drift = pan(context, 0);
    chain(veil, drift, out);
    drift.connect(sky);
    sway(context, veil.gain, 11 + voice * 4.7, 0.05 / (1 + voice * 0.4));
    sway(context, drift.pan, 19 + voice * 5.3, 0.7);
    for (const detune of [-6, 0, 7]) {
      const tone = context.createOscillator();
      tone.frequency.value = pitch;
      tone.detune.value = detune;
      tone.connect(veil);
      tone.start();
    }
  });
  const shimmer = gain(context, 0.03);
  const colour = filter(context, "bandpass", 2400, 3);
  chain(noise(context, "white"), colour, shimmer, out);
  shimmer.connect(sky);
  sway(context, colour.frequency, 14, 1100);
  sway(context, shimmer.gain, 9, 0.022);
  const ice = painted(context, (dot) => {
    nowAndThen(between(1, 3), 1.6, 5.5, (at) => {
      const side = Math.random();
      const pitch = GLINTS[Math.floor(Math.random() * GLINTS.length)]!;
      ping(dot, at, pitch, 0.5, 0.022, side);
      ping(dot, at + between(0.12, 0.3), pitch * 1.5, 0.35, 0.012, 1 - side);
    });
  });
  ice.connect(out);
  ice.connect(sky);
};

/** A drop or bubble at the shore: a tone that rises while it dies away. */
function plop(dot: Dot, at: number, pitch: number, loudness: number, side: number) {
  const start = Math.floor(at * RATE);
  const length = RATE * 0.09;
  let turn = 0;
  for (let index = 0; index < length; index += 1) {
    turn += (2 * Math.PI * pitch * (1 + (index / length) * 0.7)) / RATE;
    const level = Math.exp(-index / (length / 5)) * Math.min(1, index / 40);
    dot(start + index, loudness * level * Math.sin(turn), side);
  }
}

/** A still lake: small waves that lap at the shore, bubbles, and a loon far out. */
export const lake: Scene = (context, out) => {
  const breeze = gain(context, 0.22);
  chain(noise(context, "brown"), filter(context, "lowpass", 420), breeze, out);
  sway(context, breeze.gain, 16, 0.08);
  for (const [side, tone] of [
    [-0.55, 620],
    [0.1, 480],
    [0.6, 760],
  ] as const) {
    const lap = gain(context, 0.012);
    chain(
      noise(context, "white"),
      filter(context, "bandpass", tone, 0.9),
      lap,
      pan(context, side),
      out,
    );
    nowAndThen(between(0.2, 2.5), 2.1, 4.4, (at) => {
      lap.gain.setTargetAtTime(between(0.1, 0.26), at, 0.16);
      lap.gain.setTargetAtTime(0.05, at + 0.45, 0.14);
      lap.gain.setTargetAtTime(between(0.07, 0.14), at + 0.8, 0.12);
      lap.gain.setTargetAtTime(0.012, at + 1.1, 0.3);
    });
  }
  const bubbles = painted(context, (dot) => {
    nowAndThen(between(0.3, 1.5), 0.6, 3.2, (at) => {
      const side = between(0.15, 0.85);
      const count = between(1, 4);
      for (let index = 0; index < count; index += 1) {
        plop(dot, at + index * between(0.07, 0.16), between(420, 1000), between(0.02, 0.07), side);
      }
    });
  });
  bubbles.connect(out);
  const air = space(context, 4);
  chain(air, gain(context, 0.28), out);
  const loon = place(context, out, air, -0.3, 0.07, 0.4);
  nowAndThen(between(7, 13), 20, 28, (at) => {
    chirp(context, loon, at, 0.7, [590, 600, 610], 0.7);
    chirp(context, loon, at + 0.72, 1.5, [610, 860, 900, 895, 880], 1);
    chirp(context, loon, at + 2.25, 0.9, [870, 640, 600], 0.7);
  });
};

/** The scream of a hawk: a long falling note, made hoarse by a fast tremble. */
function scream(context: OfflineAudioContext, out: AudioNode, at: number, pitch: number) {
  const seconds = between(1.1, 1.6);
  const steps = 160;
  const glide = Array.from({ length: steps }, (_, step) => {
    const part = step / (steps - 1);
    const fall = part < 0.12 ? 0.8 + part * 1.9 : 1.03 - (part - 0.12) * 0.42;
    return pitch * fall * between(0.975, 1.025);
  });
  chirp(context, out, at, seconds, glide, 0.5);
  chirp(
    context,
    out,
    at,
    seconds,
    glide.map((step) => step * 1.5),
    0.12,
  );
  chirp(
    context,
    out,
    at,
    seconds,
    glide.map((step) => step * 2),
    0.16,
  );
}

/** High mountains: wind around the peaks, and eagles and hawks that echo from the walls. */
export const mountains: Scene = (context, out) => {
  chain(noise(context, "brown"), filter(context, "lowpass", 260), gain(context, 0.28), out);
  for (const [side, tone, seconds] of [
    [-0.6, 420, 13],
    [0.6, 620, 17.7],
  ] as const) {
    const gust = gain(context, 0.12);
    const whistle = filter(context, "bandpass", tone, 1.6);
    chain(noise(context, "white"), whistle, gust, pan(context, side), out);
    sway(context, whistle.frequency, seconds, tone * 0.35);
    sway(context, gust.gain, seconds * 0.8, 0.07);
    sway(context, gust.gain, seconds * 0.29, 0.03);
  }
  const air = space(context, 3.5);
  chain(air, gain(context, 0.22), out);
  // The opposite wall answers a moment later, softer and duller.
  const wall = context.createDelay(1);
  wall.delayTime.value = 0.62;
  chain(air, wall, filter(context, "lowpass", 2400), gain(context, 0.16), out);

  // An eagle: a row of high, thin whistles that sinks.
  const eagle = place(context, out, air, -0.35, 0.13, 0.5);
  nowAndThen(between(3, 7), 13, 20, (at) => {
    const pitch = between(2300, 2600);
    const notes = Math.round(between(5, 8));
    for (let count = 0; count < notes; count += 1) {
      const height = pitch * (1.08 - count * 0.03);
      const time = at + count * between(0.2, 0.24);
      chirp(context, eagle, time, 0.15, [height * 0.86, height * 1.12, height * 0.82], 0.75);
    }
  });
  // Two hawks, one much farther away.
  const hawk = place(context, out, air, 0.4, 0.15, 0.5);
  nowAndThen(between(9, 13), 17, 25, (at) => scream(context, hawk, at, between(2500, 2800)));
  const farHawk = place(context, out, air, 0.75, 0.03, 0.26);
  nowAndThen(between(15, 20), 19, 28, (at) => scream(context, farHawk, at, between(2700, 3000)));
};
