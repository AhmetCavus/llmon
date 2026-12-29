import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { readStored, writeStored } from "../storage";
import { AMBIENT_SOUNDS, type AmbientSound } from "./loops";
import { createSoundscape, type Soundscape } from "./soundscape";

const SOUND_KEY = "llmon-focus-sound";
const MUTED_KEY = "llmon-focus-muted";

/** Sound is allowed only after the learner used the page; browsers without the check just try. */
const canSound = () =>
  typeof AudioContext !== "undefined" && (navigator.userActivation?.hasBeenActive ?? true);

/**
 * The sound of one Focus: the ambient sound, its controls and the timer's chimes. The chosen
 * sound and mute are remembered in the browser; closing Focus ends the sound.
 */
export function useFocusSound() {
  const [sound, setSound] = useState<AmbientSound>(
    () => AMBIENT_SOUNDS.find((name) => name === readStored(SOUND_KEY)) ?? "waterfall",
  );
  const [muted, setMuted] = useState(() => readStored(MUTED_KEY) === "yes");
  const [playing, setPlaying] = useState(false);
  const scape = useRef<Soundscape | null>(null);
  useEffect(
    () => () => {
      scape.current?.dispose();
      scape.current = null;
    },
    [],
  );

  const mute = useCallback((next: boolean) => {
    setMuted(next);
    writeStored(MUTED_KEY, next ? "yes" : null);
    scape.current?.setMuted(next);
  }, []);

  const play = useCallback(
    (name: AmbientSound) => {
      if (!canSound()) {
        return;
      }
      scape.current ??= createSoundscape(muted);
      setPlaying(true);
      // Without its sound Focus still works; the control goes back to "play".
      scape.current.play(name).catch(() => setPlaying(false));
    },
    [muted],
  );

  const stop = useCallback(() => {
    setPlaying(false);
    scape.current?.stop();
  }, []);

  /** Changes to this sound, remembers it and plays it. */
  const choose = useCallback(
    (name: AmbientSound) => {
      setSound(name);
      writeStored(SOUND_KEY, name);
      play(name);
    },
    [play],
  );

  const chime = useCallback(
    (kind: "start" | "done") => {
      if (canSound()) {
        scape.current ??= createSoundscape(muted);
        scape.current.chime(kind);
      }
    },
    [muted],
  );

  return useMemo(
    () => ({
      sound,
      muted,
      playing,
      /** The timer started or resumed. */
      begin: () => {
        chime("start");
        play(sound);
      },
      /** The timer was paused or reset. */
      stop,
      /** The timer reached zero. */
      end: () => {
        stop();
        chime("done");
      },
      toggle: () => {
        if (playing) {
          stop();
          return;
        }
        // Who presses play wants to hear something.
        mute(false);
        play(sound);
      },
      choose,
      next: () =>
        choose(AMBIENT_SOUNDS[(AMBIENT_SOUNDS.indexOf(sound) + 1) % AMBIENT_SOUNDS.length]!),
      toggleMuted: () => mute(!muted),
    }),
    [chime, choose, mute, muted, play, playing, sound, stop],
  );
}
export type FocusSound = ReturnType<typeof useFocusSound>;
