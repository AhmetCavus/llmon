import * as nature from "./natureScenes";
import { LENGTH, RATE, SEAM_SECONDS, type Scene } from "./nodes";
import { hasRecording, isRecorded, loadBackground, type RecordedSound } from "./recordings";
import * as basic from "./scenes";

/**
 * The ambient sounds of Focus. Most are computed in the browser, off the main thread and part by
 * part (`partPlayer.ts`), so they never repeat. Those of `recordings.ts` are files of llmon that
 * play as a loop whose end is blended into its start.
 */
export const AMBIENT_SOUNDS = [
  "waterfall",
  "birds",
  "waves",
  "rain",
  "calm",
  "campfire",
  "monsoon",
  "deepSea",
  "summerNight",
  "aurora",
  "lake",
  "mountains",
  "steppe",
] as const;
export type AmbientSound = (typeof AMBIENT_SOUNDS)[number];

/** The scenes that can be computed; the lake and the waterfall only stand in for a missing recording. */
const SCENES = { ...basic, ...nature } satisfies Partial<Record<AmbientSound, Scene>>;
export type ComputedSound = keyof typeof SCENES;

export const isPlayedFromFile = (sound: AmbientSound): sound is RecordedSound =>
  isRecorded(sound) && hasRecording(sound);
export const isComputable = (sound: AmbientSound): sound is ComputedSound => sound in SCENES;

/** The sounds this build can play: a recording can be missing. */
export const OFFERED_SOUNDS = AMBIENT_SOUNDS.filter(
  (sound) => isPlayedFromFile(sound) || isComputable(sound),
);

/** How loud each loop is on average, and the peak none may exceed. Scenes with single calls leave pauses. */
const LEVELS: Record<AmbientSound, number> = {
  waterfall: 0.07,
  birds: 0.03,
  waves: 0.07,
  rain: 0.05,
  calm: 0.06,
  campfire: 0.045,
  monsoon: 0.055,
  deepSea: 0.06,
  summerNight: 0.03,
  aurora: 0.05,
  lake: 0.045,
  mountains: 0.045,
  steppe: 0.034,
};
const PEAK = 0.6;

/** The factor that brings a sound to its level. */
function scaleOf(buffer: AudioBuffer, sound: AmbientSound): number {
  let energy = 0;
  let peak = 0;
  for (let side = 0; side < 2; side += 1) {
    for (const value of buffer.getChannelData(side)) {
      energy += value * value;
      peak = Math.max(peak, Math.abs(value));
    }
  }
  const average = Math.sqrt(energy / (buffer.length * 2));
  return Math.min(LEVELS[sound] / average, PEAK / peak);
}

function louder(buffer: AudioBuffer, scale: number): AudioBuffer {
  for (let side = 0; side < 2; side += 1) {
    const data = buffer.getChannelData(side);
    for (let index = 0; index < data.length; index += 1) {
      data[index]! *= scale;
    }
  }
  return buffer;
}

/**
 * Computes parts of a sound, each new and `LENGTH` seconds long. All get the factor of the first
 * one, so that the wind behind the calls stays equally loud from part to part.
 */
export function partMaker(sound: ComputedSound) {
  let common: number | null = null;
  return async (): Promise<AudioBuffer> => {
    const context = new OfflineAudioContext(2, RATE * LENGTH, RATE);
    SCENES[sound](context, context.destination);
    const part = await context.startRendering();
    common ??= scaleOf(part, sound);
    return louder(part, common);
  };
}

/** Prepares a recording as a loop without a gap, at its level. */
export async function recordedLoop(sound: RecordedSound): Promise<AudioBuffer> {
  const recorded = await loadBackground(sound, new OfflineAudioContext(2, 1, RATE));
  const seam = RATE * SEAM_SECONDS;
  const loop = new AudioBuffer({
    length: recorded.length - seam,
    numberOfChannels: 2,
    sampleRate: RATE,
  });
  for (let side = 0; side < 2; side += 1) {
    const from = recorded.getChannelData(side);
    const to = loop.getChannelData(side);
    to.set(from.subarray(0, to.length));
    for (let index = 0; index < seam; index += 1) {
      // Equal power: the two signals are unrelated, so their squares add up.
      const turn = (index / seam) * (Math.PI / 2);
      to[index] = from[index]! * Math.sin(turn) + from[to.length + index]! * Math.cos(turn);
    }
  }
  return louder(loop, scaleOf(loop, sound));
}
