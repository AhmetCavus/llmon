/** Building blocks of the ambient sounds. */
export const RATE = 32_000;
export const LOOP_SECONDS = 60;
/** Rendered beyond the end of a part and blended into the start of what follows. */
export const SEAM_SECONDS = 4;
export const LENGTH = LOOP_SECONDS + SEAM_SECONDS;

export type Scene = (context: OfflineAudioContext, out: AudioNode) => void;

export const between = (low: number, high: number) => low + Math.random() * (high - low);

/** Stereo noise with a different signal on each side, which makes it sound wide. */
export function noise(
  context: OfflineAudioContext,
  kind: "white" | "brown",
): AudioBufferSourceNode {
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

export function filter(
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

export function gain(context: BaseAudioContext, value: number): GainNode {
  const node = context.createGain();
  node.gain.value = value;
  return node;
}

export function pan(context: OfflineAudioContext, value: number): StereoPannerNode {
  const node = context.createStereoPanner();
  node.pan.value = value;
  return node;
}

/** Connects the nodes in a row and returns the last one. */
export function chain(first: AudioNode, ...others: AudioNode[]): AudioNode {
  return others.reduce((from, to) => from.connect(to), first);
}

/** Lets a parameter wander slowly around its value. */
export function sway(
  context: OfflineAudioContext,
  target: AudioParam,
  seconds: number,
  depth: number,
) {
  const wave = context.createOscillator();
  wave.frequency.value = 1 / seconds;
  wave.connect(gain(context, depth)).connect(target);
  wave.start();
}

/** An echo of an open space: noise that dies away. */
export function space(context: OfflineAudioContext, seconds: number): ConvolverNode {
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

/** One note of an animal: a tone that glides through the given frequencies. */
export function chirp(
  context: OfflineAudioContext,
  out: AudioNode,
  at: number,
  seconds: number,
  glide: readonly number[],
  loudness: number,
  wave: OscillatorType = "sine",
) {
  const tone = context.createOscillator();
  tone.type = wave;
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

/** Adds a value to both sides, `side` from 0 (left) to 1 (right). */
export type Dot = (index: number, value: number, side: number) => void;

/** A source painted sample by sample: thousands of short sounds would be too many nodes. */
export function painted(
  context: OfflineAudioContext,
  paint: (dot: Dot) => void,
): AudioBufferSourceNode {
  const buffer = context.createBuffer(2, RATE * LENGTH, RATE);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);
  paint((index, value, side) => {
    if (index < left.length) {
      left[index]! += value * (1 - side);
      right[index]! += value * side;
    }
  });
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.start();
  return source;
}

/** A short struck tone, such as a drop: `ring` is how many seconds it takes to die away. */
export function ping(
  dot: Dot,
  at: number,
  pitch: number,
  ring: number,
  loudness: number,
  side: number,
) {
  const start = Math.floor(at * RATE);
  const fade = ring * RATE;
  for (let index = 0; index < fade * 7; index += 1) {
    const level = Math.exp(-index / fade) * Math.min(1, index / 12);
    dot(start + index, loudness * level * Math.sin((2 * Math.PI * pitch * index) / RATE), side);
  }
}
