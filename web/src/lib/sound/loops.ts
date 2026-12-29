import * as nature from "./natureScenes";
import { LENGTH, LOOP_SECONDS, RATE, SEAM_SECONDS, type Scene } from "./nodes";
import * as basic from "./scenes";

/**
 * The ambient sounds of Focus, made in the browser: no files, no licences and no requests.
 * Each is rendered once, off the main thread, into a loop whose end is blended into its start,
 * so playing it needs a single node and no timers (hidden tabs slow those down).
 */
export const AMBIENT_SOUNDS = [
  "waterfall",
  "birds",
  "waves",
  "rain",
  "calm",
  "campfire",
  "monsoon",
  "summerNight",
  "aurora",
  "lake",
  "mountains",
] as const;
export type AmbientSound = (typeof AMBIENT_SOUNDS)[number];

/** How loud each loop is on average, and the peak none may exceed. Scenes with single calls leave pauses. */
const LEVELS: Record<AmbientSound, number> = {
  waterfall: 0.07,
  birds: 0.03,
  waves: 0.07,
  rain: 0.05,
  calm: 0.06,
  campfire: 0.045,
  monsoon: 0.055,
  summerNight: 0.03,
  aurora: 0.05,
  lake: 0.045,
  mountains: 0.045,
};
const PEAK = 0.6;

const SCENES: Record<AmbientSound, Scene> = { ...basic, ...nature };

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
