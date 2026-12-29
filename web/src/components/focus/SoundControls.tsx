import type { FocusSound } from "../../lib/sound/useFocusSound";
import { usePreferences } from "../../lib/preferences";
import { DialogAction } from "../Dialog";

/** The ambient sound in Focus's header: its name, play or pause, next and mute. */
export function SoundControls({ sound }: { sound: FocusSound }) {
  const { copy } = usePreferences();
  const text = copy.focus.sound;
  return (
    <div className="sound-controls" role="group" aria-label={text.title}>
      <span className="meta" role="status">
        {text.names[sound.sound]}
      </span>
      <DialogAction
        icon={sound.playing ? "pause" : "play"}
        label={sound.playing ? text.pause : text.play}
        tone="primary"
        onClick={sound.toggle}
      />
      <DialogAction icon="skip" label={text.next} tone="secondary" onClick={sound.next} />
      <DialogAction
        icon={sound.muted ? "speakerOff" : "speaker"}
        label={sound.muted ? text.unmute : text.mute}
        tone="destructive"
        onClick={sound.toggleMuted}
      />
    </div>
  );
}
