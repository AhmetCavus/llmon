import { RATE } from "./nodes";

/**
 * The ambient sounds that are recordings, because computed ones sounded artificial. Each has a
 * long background, and most a sheet of single calls that `callPlayer.ts` plays over it at random.
 * They are not in the public repository (see `assets/sounds/README.md`), so any of them
 * can be missing.
 */
export const RECORDED_SOUNDS = ["campfire", "monsoon", "deepSea", "mountains"] as const;
export type RecordedSound = (typeof RECORDED_SOUNDS)[number];
/** Those with single calls; the deep sea is only water. */
export const CALLING_SOUNDS = ["campfire", "monsoon", "mountains"] as const;
export type CallingSound = (typeof CALLING_SOUNDS)[number];

const FILES = import.meta.glob<string>("../../assets/sounds/*.mp3", {
  eager: true,
  query: "?url",
  import: "default",
});
const fileOf = (name: string) => FILES[`../../assets/sounds/${name}.mp3`];
const callsOf = (name: CallingSound) => `${name}-calls`;

export const isRecorded = (name: string): name is RecordedSound =>
  RECORDED_SOUNDS.some((recorded) => recorded === name);
export const hasCalls = (name: string): name is CallingSound =>
  CALLING_SOUNDS.some((calling) => calling === name);
export const hasRecording = (name: RecordedSound) =>
  fileOf(name) !== undefined && (!hasCalls(name) || fileOf(callsOf(name)) !== undefined);

/** Loads a file at the context's sample rate. */
async function load(name: string, context: BaseAudioContext): Promise<AudioBuffer> {
  const file = fileOf(name);
  if (!file) {
    throw new Error(`This build has no recording of ${name}`);
  }
  const response = await fetch(file);
  if (!response.ok) {
    throw new Error(`The recording of ${name} could not be loaded`);
  }
  return context.decodeAudioData(await response.arrayBuffer());
}

export const loadBackground = (name: RecordedSound, context: BaseAudioContext) =>
  load(name, context);
export const loadCalls = (name: CallingSound) =>
  load(callsOf(name), new OfflineAudioContext(2, 1, RATE));
