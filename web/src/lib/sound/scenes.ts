import {
  between,
  chain,
  chirp,
  filter,
  gain,
  LENGTH,
  LOOP_SECONDS,
  noise,
  painted,
  pan,
  ping,
  space,
  sway,
  type Scene,
} from "./nodes";

/** Falling water: a deep rumble, the body of the fall and a fine spray, each breathing slowly. */
export const waterfall: Scene = (context, out) => {
  const rumble = gain(context, 1.1);
  chain(noise(context, "brown"), filter(context, "lowpass", 240), rumble, out);
  sway(context, rumble.gain, 13, 0.25);
  const body = gain(context, 0.34);
  const bodyTone = filter(context, "bandpass", 700, 0.45);
  chain(noise(context, "white"), bodyTone, body, out);
  sway(context, bodyTone.frequency, 17, 130);
  sway(context, body.gain, 7.3, 0.05);
  const spray = gain(context, 0.055);
  chain(noise(context, "white"), filter(context, "highpass", 2600), spray, out);
  sway(context, spray.gain, 9.1, 0.018);
};

/** The phrases birds sing; each returns how long it takes. */
const SONGS: readonly ((
  sing: (at: number, seconds: number, glide: readonly number[], loudness: number) => void,
  at: number,
  pitch: number,
) => number)[] = [
  // Two clear notes, the second lower, like a great tit.
  (sing, at, pitch) => {
    const times = Math.round(between(3, 5));
    for (let index = 0; index < times; index += 1) {
      sing(at + index * 0.42, 0.13, [pitch * 1.28, pitch * 1.3, pitch * 1.27], 0.8);
      sing(at + index * 0.42 + 0.18, 0.17, [pitch, pitch * 1.01, pitch * 0.98], 1);
    }
    return times * 0.42;
  },
  // A falling run that speeds up, like a chaffinch.
  (sing, at, pitch) => {
    let time = at;
    for (let index = 0; index < 11; index += 1) {
      const height = pitch * (1.45 - index * 0.055);
      sing(time, 0.075, [height * 1.12, height, height * 0.86], 0.5 + index * 0.04);
      time += 0.14 - index * 0.005;
    }
    sing(time, 0.22, [pitch * 0.9, pitch * 1.35, pitch * 0.8], 1);
    return time + 0.22 - at;
  },
  // Slow, whistled notes, like a blackbird.
  (sing, at, pitch) => {
    let time = at;
    for (let index = 0; index < 4; index += 1) {
      const from = pitch * between(0.5, 0.72);
      const seconds = between(0.18, 0.36);
      sing(time, seconds, [from, from * between(0.9, 1.2), from * between(0.85, 1.15)], 0.9);
      time += seconds + between(0.05, 0.14);
    }
    return time - at;
  },
];

/** Birds near and far in the open, over a light wind. */
export const birds: Scene = (context, out) => {
  const wind = gain(context, 0.1);
  chain(noise(context, "brown"), filter(context, "lowpass", 480), wind, out);
  sway(context, wind.gain, 15, 0.05);
  const air = space(context, 1.8);
  chain(air, gain(context, 0.16), out);
  for (let bird = 0; bird < 4; bird += 1) {
    const nearness = [1, 0.6, 0.35, 0.2][bird]!;
    const place = pan(context, [-0.35, 0.55, -0.8, 0.15][bird]!);
    chain(place, gain(context, 0.22 * nearness), out);
    chain(place, gain(context, 0.5), air);
    const song = SONGS[bird % SONGS.length]!;
    const pitch = between(2900, 3900);
    const sing = (at: number, seconds: number, glide: readonly number[], loudness: number) => {
      if (at + seconds < LENGTH) {
        chirp(context, place, at, seconds, glide, loudness);
      }
    };
    for (let at = between(0.5, 6); at < LENGTH; at += between(2.5, 15)) {
      at += song(sing, at, pitch * between(0.97, 1.03));
    }
  }
};

/** Waves on a beach: each swells, breaks and runs out; the next one is never the same. */
export const waves: Scene = (context, out) => {
  chain(noise(context, "brown"), filter(context, "lowpass", 160), gain(context, 0.55), out);
  for (const side of [-0.45, 0.45]) {
    const surf = gain(context, 0.03);
    const tone = filter(context, "lowpass", 500, 0.4);
    chain(noise(context, "white"), tone, surf, pan(context, side), out);
    let at = side < 0 ? 0.2 : 4.5;
    while (at < LENGTH - 0.5) {
      const swell = between(3, 4.2);
      const run = between(4, 6);
      const height = between(0.22, 0.42);
      surf.gain.setTargetAtTime(height, at, swell * 0.5);
      surf.gain.setTargetAtTime(0.03, at + swell, run * 0.3);
      tone.frequency.setTargetAtTime(between(1900, 3000), at + swell * 0.3, swell * 0.4);
      tone.frequency.setTargetAtTime(480, at + swell + 0.4, run * 0.28);
      at += swell + run;
    }
  }
};

/** Steady rain with single drops close by. */
export const rain: Scene = (context, out) => {
  const fall = gain(context, 0.17);
  chain(
    noise(context, "white"),
    filter(context, "highpass", 900),
    filter(context, "lowpass", 7500),
    fall,
    out,
  );
  sway(context, fall.gain, 19, 0.035);
  chain(noise(context, "brown"), filter(context, "lowpass", 320), gain(context, 0.4), out);
  const drops = painted(context, (dot) => {
    for (let drop = 0; drop < LENGTH * 22; drop += 1) {
      const loudness = 0.16 * Math.random() ** 3;
      ping(dot, between(0, LENGTH), between(1100, 4200), 0.006, loudness, Math.random());
    }
  });
  drops.connect(out);
};

/** Long soft chords that melt into each other; the last one leads back to the first. */
const CHORDS = [
  [110, 164.81, 220, 277.18, 329.63],
  [92.5, 138.59, 220, 277.18, 415.3],
  [73.42, 146.83, 220, 277.18, 369.99],
  [82.41, 164.81, 207.65, 246.94, 369.99],
] as const;

/** The loop holds the row of chords twice. */
const CHORD_SECONDS = LOOP_SECONDS / (CHORDS.length * 2);

export const calm: Scene = (context, out) => {
  const hall = space(context, 4);
  chain(hall, gain(context, 0.12), out);
  const warm = filter(context, "lowpass", 900, 0.3);
  warm.connect(out);
  warm.connect(hall);
  sway(context, warm.frequency, 23, 260);
  const each = CHORD_SECONDS;
  // One more than fits, so the seam blends the first chord with itself.
  for (let index = 0; index * each < LENGTH; index += 1) {
    const at = index * each;
    const end = Math.min(LENGTH, at + each + 3);
    CHORDS[index % CHORDS.length]!.forEach((pitch, voice) => {
      const envelope = gain(context, 0);
      envelope.gain.setValueAtTime(0, at);
      envelope.gain.linearRampToValueAtTime(0.13 / (1 + voice * 0.35), Math.min(at + 5, end));
      envelope.gain.setTargetAtTime(0, at + each - 2.5, 1.6);
      chain(envelope, pan(context, (voice % 2 ? 1 : -1) * voice * 0.14), warm);
      for (const detune of [-5, 5]) {
        const tone = context.createOscillator();
        tone.type = voice < 2 ? "triangle" : "sine";
        tone.frequency.value = pitch;
        tone.detune.value = detune;
        tone.connect(envelope);
        tone.start(at);
        tone.stop(end);
      }
    });
  }
};
