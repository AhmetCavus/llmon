/**
 * The ambient sounds that are recordings, because computed ones sounded artificial. They are not
 * in the public repository (see `assets/sounds/README.md`), so any of them can be missing.
 */
export const RECORDED_SOUNDS = ["monsoon", "deepSea"] as const;
export type RecordedSound = (typeof RECORDED_SOUNDS)[number];

const FILES = import.meta.glob<string>("../../assets/sounds/*.mp3", {
  eager: true,
  query: "?url",
  import: "default",
});
const fileOf = (name: RecordedSound) => FILES[`../../assets/sounds/${name}.mp3`];

export const isRecorded = (name: string): name is RecordedSound =>
  RECORDED_SOUNDS.some((recorded) => recorded === name);
export const hasRecording = (name: RecordedSound) => fileOf(name) !== undefined;

/** Loads a recording at the context's sample rate. */
export async function loadRecording(
  name: RecordedSound,
  context: BaseAudioContext,
): Promise<AudioBuffer> {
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
