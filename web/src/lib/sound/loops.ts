/**
 * The ambient sounds of Focus, made in the browser: no files, no licences and no requests.
 * Each is rendered once, off the main thread, into a loop whose end is blended into its start,
 * so playing it needs a single node and no timers (hidden tabs slow those down).
 */
export const AMBIENT_SOUNDS = ["waterfall", "birds", "waves", "rain", "calm"] as const;
export type AmbientSound = (typeof AMBIENT_SOUNDS)[number];

const RATE = 32_000;
const LOOP_SECONDS = 60;
/** Rendered beyond the loop's end and blended into its start. */
const SEAM_SECONDS = 4;
const LENGTH = LOOP_SECONDS + SEAM_SECONDS;

/** How loud each loop is on average, and the peak none may exceed. Birds leave long pauses. */
const LEVELS: Record<AmbientSound, number> = {
  waterfall: 0.07,
  birds: 0.03,
  waves: 0.07,
  rain: 0.05,
  calm: 0.06,
};
const PEAK = 0.6;

type Scene = (context: OfflineAudioContext, out: AudioNode) => void;

const between = (low: number, high: number) => low + Math.random() * (high - low);

/** Stereo noise with a different signal on each side, which makes it sound wide. */
function noise(context: OfflineAudioContext, kind: "white" | "brown"): AudioBufferSourceNode {
  const buffer = context.createBuffer(2, RATE * 11, RATE);
  for (let side = 0; side < 2; side += 1) {
    const data = buffer.getChannelData(side);
    let low = 0;
    for (let index = 0; index < data.length; index += 1) {
      const white = Math.random() * 2 - 1;
      low = (low + 0.02 * white) / 1.02;
      data[index] = kind === "white" ? white : low * 3.5;
    }
  }
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.start();
  return source;
}

function filter(
  context: OfflineAudioContext,
  type: BiquadFilterType,
  frequency: number,
  q = 0.7,
): BiquadFilterNode {
  const node = context.createBiquadFilter();
  node.type = type;
  node.frequency.value = frequency;
  node.Q.value = q;
  return node;
}

function gain(context: BaseAudioContext, value: number): GainNode {
  const node = context.createGain();
  node.gain.value = value;
  return node;
}

function pan(context: OfflineAudioContext, value: number): StereoPannerNode {
  const node = context.createStereoPanner();
  node.pan.value = value;
  return node;
}

/** Connects the nodes in a row and returns the last one. */
function chain(first: AudioNode, ...others: AudioNode[]): AudioNode {
  return others.reduce((from, to) => from.connect(to), first);
}

/** Lets a parameter wander slowly around its value. */
function sway(context: OfflineAudioContext, target: AudioParam, seconds: number, depth: number) {
  const wave = context.createOscillator();
  wave.frequency.value = 1 / seconds;
  wave.connect(gain(context, depth)).connect(target);
  wave.start();
}

/** An echo of an open space: noise that dies away. */
function space(context: OfflineAudioContext, seconds: number): ConvolverNode {
  const buffer = context.createBuffer(2, Math.ceil(RATE * seconds), RATE);
  for (let side = 0; side < 2; side += 1) {
    const data = buffer.getChannelData(side);
    for (let index = 0; index < data.length; index += 1) {
      data[index] = (Math.random() * 2 - 1) * (1 - index / data.length) ** 3;
    }
  }
  const node = context.createConvolver();
  node.buffer = buffer;
  return node;
}

/** Falling water: a deep rumble, the body of the fall and a fine spray, each breathing slowly. */
const waterfall: Scene = (context, out) => {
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

/** One note of a bird: a pure tone that glides through the given frequencies. */
function chirp(
  context: OfflineAudioContext,
  out: AudioNode,
  at: number,
  seconds: number,
  glide: readonly number[],
  loudness: number,
) {
  const tone = context.createOscillator();
  tone.frequency.setValueCurveAtTime(Float32Array.from(glide), at, seconds);
  const envelope = gain(context, 0);
  envelope.gain.setValueCurveAtTime(
    Float32Array.from([0, 0.8, 1, 0.75, 0.35, 0].map((step) => step * loudness)),
    at,
    seconds,
  );
  tone.connect(envelope).connect(out);
  tone.start(at);
  tone.stop(at + seconds + 0.01);
}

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
const birds: Scene = (context, out) => {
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
const waves: Scene = (context, out) => {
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
const rain: Scene = (context, out) => {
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
  // Thousands of nodes would be slow, so the drops are written into a buffer directly.
  const drops = context.createBuffer(2, RATE * LENGTH, RATE);
  for (let drop = 0; drop < LENGTH * 22; drop += 1) {
    const start = Math.floor(Math.random() * (drops.length - 2000));
    const pitch = between(1100, 4200);
    const loudness = 0.16 * Math.random() ** 3;
    const right = Math.random();
    for (let index = 0; index < 1400; index += 1) {
      const fade = Math.exp(-index / 190) * Math.min(1, index / 12);
      const value = loudness * fade * Math.sin((2 * Math.PI * pitch * index) / RATE);
      drops.getChannelData(0)[start + index]! += value * (1 - right);
      drops.getChannelData(1)[start + index]! += value * right;
    }
  }
  const source = context.createBufferSource();
  source.buffer = drops;
  source.start();
  source.connect(out);
};

/** Long soft chords that melt into each other; the last one leads back to the first. */
const CHORDS = [
  [110, 164.81, 220, 277.18, 329.63],
  [92.5, 138.59, 220, 277.18, 415.3],
  [73.42, 146.83, 220, 277.18, 369.99],
  [82.41, 164.81, 207.65, 246.94, 369.99],
] as const;

const calm: Scene = (context, out) => {
  const hall = space(context, 4);
  chain(hall, gain(context, 0.12), out);
  const warm = filter(context, "lowpass", 900, 0.3);
  warm.connect(out);
  warm.connect(hall);
  sway(context, warm.frequency, 23, 260);
  const each = LOOP_SECONDS / CHORDS.length;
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

const SCENES: Record<AmbientSound, Scene> = { waterfall, birds, waves, rain, calm };

/** Renders a sound as a loop without a gap, at its level. */
export async function renderLoop(sound: AmbientSound): Promise<AudioBuffer> {
  const context = new OfflineAudioContext(2, RATE * LENGTH, RATE);
  SCENES[sound](context, context.destination);
  const rendered = await context.startRendering();
  const loop = new AudioBuffer({
    length: RATE * LOOP_SECONDS,
    numberOfChannels: 2,
    sampleRate: RATE,
  });
  const seam = RATE * SEAM_SECONDS;
  let energy = 0;
  let peak = 0;
  for (let side = 0; side < 2; side += 1) {
    const from = rendered.getChannelData(side);
    const to = loop.getChannelData(side);
    to.set(from.subarray(0, to.length));
    for (let index = 0; index < seam; index += 1) {
      // Equal power: the two signals are unrelated, so their squares add up.
      const turn = (index / seam) * (Math.PI / 2);
      to[index] = from[index]! * Math.sin(turn) + from[to.length + index]! * Math.cos(turn);
    }
    for (const value of to) {
      energy += value * value;
      peak = Math.max(peak, Math.abs(value));
    }
  }
  const average = Math.sqrt(energy / (loop.length * 2));
  const scale = Math.min(LEVELS[sound] / average, PEAK / peak);
  for (let side = 0; side < 2; side += 1) {
    const data = loop.getChannelData(side);
    for (let index = 0; index < data.length; index += 1) {
      data[index]! *= scale;
    }
  }
  return loop;
}
