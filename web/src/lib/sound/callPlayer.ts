import { between } from "./nodes";
import type { RecordedSound } from "./recordings";

interface CallPlan {
  /** The length of one call's place on the sheet, in seconds. */
  slot: number;
  /** The silence between two calls, in seconds. */
  pause: readonly [number, number];
  /** The peak of the loudest call. */
  level: number;
}

const PLANS: Record<RecordedSound, CallPlan> = {
  campfire: { slot: 3, pause: [1, 9], level: 0.16 },
  monsoon: { slot: 9, pause: [2, 16], level: 0.1 },
  deepSea: { slot: 12, pause: [8, 34], level: 0.12 },
  mountains: { slot: 8, pause: [7, 30], level: 0.11 },
};
/** The peak of every call on a sheet. */
const SHEET_PEAK = 0.8;
/** Calls are planned this far ahead, since hidden tabs run timers only once a minute. */
const AHEAD_SECONDS = 150;
const PLAN_EVERY_MS = 30_000;

/**
 * Plays single calls at random times, never the same one twice in a row, each a little different
 * in pitch, loudness and side, so that no pattern comes back. Returns what ends it.
 */
export function playCalls(
  context: AudioContext,
  sheet: AudioBuffer,
  name: RecordedSound,
  out: AudioNode,
): (at: number) => void {
  const { slot, pause, level } = PLANS[name];
  const count = Math.max(1, Math.round(sheet.duration / slot));
  const planned = new Set<AudioBufferSourceNode>();
  let next = context.currentTime + between(...pause);
  let last = -1;

  function plan() {
    // After a long sleep of the device the missed calls are left out.
    next = Math.max(next, context.currentTime);
    while (next < context.currentTime + AHEAD_SECONDS) {
      const step = last < 0 ? 0 : 1 + Math.floor(Math.random() * (count - 1));
      last = last < 0 ? Math.floor(Math.random() * count) : (last + step) % count;
      const source = context.createBufferSource();
      source.buffer = sheet;
      const speed = between(0.92, 1.08);
      source.playbackRate.value = speed;
      const loudness = context.createGain();
      loudness.gain.value = (level / SHEET_PEAK) * between(0.35, 1);
      const side = context.createStereoPanner();
      side.pan.value = between(-0.7, 0.7);
      source.connect(loudness).connect(side).connect(out);
      source.start(next, last * slot, slot);
      planned.add(source);
      source.onended = () => {
        planned.delete(source);
        side.disconnect();
      };
      next += slot / speed + between(...pause);
    }
  }
  plan();
  const timer = window.setInterval(plan, PLAN_EVERY_MS);
  return (at) => {
    window.clearInterval(timer);
    for (const source of planned) {
      source.stop(at);
    }
  };
}
