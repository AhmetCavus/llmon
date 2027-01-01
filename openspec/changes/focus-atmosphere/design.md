# Design

## Context

The aurora is one WebGL shader with one clock. The timer counts in `FocusTimer`, which is not on screen during the quiz and the finish step.

## Goals / Non-Goals

**Goals:** motion that is seen at a glance and stays calm; sound that starts with the work and can be silenced at once. **Non-Goals:** a music player.

## Decisions

**Reactions are cues.** `useStage` holds the last cue (`surge`, `meteor`) and the motion choice; the aurora plays a cue once. Surges take seconds and never flash.

**The learner's motion choice wins over the system's.** Reduced motion stays the default for those who set it, but a remote desktop or an energy setting often sets it unasked, and then the learner has a way out. Everyone else gets a way to stop the motion.

**A paused timer slows and dims the aurora** instead of freezing it.

**Sounds are generated, not downloaded.** Each is rendered once with `OfflineAudioContext` into a one-minute loop whose end is blended into its start, then played by a single looping node. Nothing is scheduled while it plays, so a hidden tab with throttled timers sounds the same. No licence, no files, no request, and the content security policy stays. Alternative: recordings, which sound more natural but need licensed files of several MB; they can replace a generated loop later.

**The timer drives the sound.** Start and resume play, pause, reset and the end stop. Play and pause also work on their own. Mute covers the chimes as well and is remembered, as is the chosen sound.

**The controls stand in the header,** which stays visible in the quiz and the finish step. The end of the timer is watched by the screen for the same reason.

## Risks / Trade-offs

- [Browsers block sound before the first click] → After a reload with a running timer the sound waits for Play.
- [Generated animals (birds, frogs, eagles, owls) sound less natural than recordings] → Accepted for now; see above.
- [A brighter surge lowers contrast] → The contrast is measured at the peak of a surge.
