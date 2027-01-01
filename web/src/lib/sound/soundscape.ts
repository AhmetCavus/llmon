import { playCalls } from "./callPlayer";
import {
  isComputable,
  isPlayedFromFile,
  partMaker,
  recordedLoop,
  type AmbientSound,
} from "./loops";
import { playParts } from "./partPlayer";
import { hasCalls, loadCalls } from "./recordings";

export type Chime = "start" | "done";

const FADE_IN_SECONDS = 2.5;
const FADE_OUT_SECONDS = 1.4;

/** The notes of a chime: pitch in Hz, when it is struck and how long it rings, in seconds. */
const CHIMES: Record<Chime, readonly { pitch: number; at: number; rings: number }[]> = {
  start: [
    { pitch: 587.33, at: 0, rings: 1.6 },
    { pitch: 880, at: 0.16, rings: 2.2 },
  ],
  done: [
    { pitch: 880, at: 0, rings: 2 },
    { pitch: 739.99, at: 0.32, rings: 2.2 },
    { pitch: 587.33, at: 0.64, rings: 3.4 },
  ],
};
/** The overtones that make a struck note sound like a bell. */
const OVERTONES = [
  { ratio: 1, share: 1 },
  { ratio: 2.76, share: 0.28 },
  { ratio: 5.4, share: 0.1 },
] as const;

/** A sound that is ready to play: `start` plays it into a node and returns what ends it. */
interface Prepared {
  sound: AmbientSound;
  start: (context: AudioContext, out: AudioNode) => (at: number) => void;
}

async function prepare(sound: AmbientSound): Promise<Prepared> {
  if (!isPlayedFromFile(sound)) {
    if (!isComputable(sound)) {
      throw new Error(`This build cannot play ${sound}`);
    }
    const compute = partMaker(sound);
    const first = await compute();
    return { sound, start: (context, out) => playParts(context, first, compute, out) };
  }
  const [loop, calls] = await Promise.all([
    recordedLoop(sound),
    hasCalls(sound) ? loadCalls(sound) : null,
  ]);
  return {
    sound,
    start: (context, out) => {
      const source = context.createBufferSource();
      source.buffer = loop;
      source.loop = true;
      source.connect(out);
      source.start();
      const endCalls = calls && hasCalls(sound) ? playCalls(context, calls, sound, out) : null;
      return (at) => {
        source.stop(at);
        endCalls?.(at);
      };
    },
  };
}

/**
 * Plays Focus's sounds: one ambient sound at a time, blended into the next, and the chimes over
 * it. Create it on a click, since browsers keep a page silent until then.
 */
export function createSoundscape(muted: boolean) {
  const context = new AudioContext();
  const master = context.createGain();
  master.gain.value = muted ? 0 : 1;
  master.connect(context.destination);
  let current: { level: GainNode; end: (at: number) => void } | null = null;
  let last: Prepared | null = null;
  /** Counts the requests, so a loop that is ready too late is dropped. */
  let request = 0;

  const wake = () => {
    // It stays pending while the browser blocks sound; nothing depends on it.
    context.resume().catch(() => undefined);
  };

  /** Moves a level to a value from where it is now, also in the middle of another fade. */
  function fade(level: AudioParam, value: number, seconds: number) {
    const now = context.currentTime;
    level.cancelScheduledValues(now);
    level.setTargetAtTime(value, now, seconds / 4);
  }

  function silence() {
    if (current) {
      fade(current.level.gain, 0, FADE_OUT_SECONDS);
      current.end(context.currentTime + FADE_OUT_SECONDS * 1.5);
      current = null;
    }
  }

  return {
    /** Fades a sound in, in place of the one that plays. */
    async play(sound: AmbientSound): Promise<void> {
      const mine = ++request;
      wake();
      const prepared = last?.sound === sound ? last : await prepare(sound);
      if (mine !== request) {
        return;
      }
      last = prepared;
      silence();
      const level = context.createGain();
      level.gain.value = 0;
      level.connect(master);
      fade(level.gain, 1, FADE_IN_SECONDS);
      current = { level, end: prepared.start(context, level) };
    },
    stop() {
      request += 1;
      silence();
    },
    chime(kind: Chime) {
      wake();
      const now = context.currentTime + 0.02;
      for (const { pitch, at, rings } of CHIMES[kind]) {
        for (const { ratio, share } of OVERTONES) {
          const tone = context.createOscillator();
          tone.frequency.value = pitch * ratio;
          const level = context.createGain();
          const start = now + at;
          const end = start + rings / Math.sqrt(ratio);
          level.gain.setValueAtTime(0, start);
          level.gain.linearRampToValueAtTime(0.13 * share, start + 0.012);
          level.gain.exponentialRampToValueAtTime(0.0001, end);
          tone.connect(level).connect(master);
          tone.start(start);
          tone.stop(end);
        }
      }
    },
    setMuted(next: boolean) {
      fade(master.gain, next ? 0 : 1, 0.2);
    },
    /** Fades everything out and gives the audio device back. */
    dispose() {
      request += 1;
      silence();
      fade(master.gain, 0, 0.4);
      window.setTimeout(() => void context.close(), 500);
    },
  };
}
export type Soundscape = ReturnType<typeof createSoundscape>;
