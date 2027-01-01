import { LOOP_SECONDS, SEAM_SECONDS } from "./nodes";

const STEPS = 33;
/** Equal power: two unrelated parts are as loud together as one alone. */
const RISE = Float32Array.from({ length: STEPS }, (_, step) =>
  Math.sin((step / (STEPS - 1)) * (Math.PI / 2)),
);
const FALL = RISE.slice().reverse();

/**
 * Plays a computed sound without an end: while one part plays, the next one is computed, and
 * they blend into each other. Every part is new, so its birds never call in the same order.
 * It follows the end of the parts instead of a timer, which hidden tabs slow down. Returns what
 * ends it.
 */
export function playParts(
  context: AudioContext,
  first: AudioBuffer,
  compute: () => Promise<AudioBuffer>,
  out: AudioNode,
): (at: number) => void {
  const playing = new Set<AudioBufferSourceNode>();
  let ended = false;

  function play(part: AudioBuffer, at: number, opening: boolean) {
    const source = context.createBufferSource();
    source.buffer = part;
    const level = context.createGain();
    if (!opening) {
      level.gain.setValueCurveAtTime(RISE, at, SEAM_SECONDS);
    }
    level.gain.setValueCurveAtTime(FALL, at + LOOP_SECONDS, SEAM_SECONDS);
    source.connect(level).connect(out);
    source.start(at);
    playing.add(source);
    return new Promise<void>((resolve) => {
      source.onended = () => {
        playing.delete(source);
        level.disconnect();
        resolve();
      };
    });
  }

  async function goOn() {
    let part = first;
    let at = context.currentTime + 0.05;
    let over = play(part, at, true);
    while (!ended) {
      // Without a new part the last one is heard again.
      part = await compute().catch(() => part);
      if (ended) {
        return;
      }
      at = Math.max(at + LOOP_SECONDS, context.currentTime + 0.05);
      const next = play(part, at, false);
      await over;
      over = next;
    }
  }
  void goOn();
  return (at) => {
    ended = true;
    for (const source of playing) {
      source.stop(at);
    }
  };
}
