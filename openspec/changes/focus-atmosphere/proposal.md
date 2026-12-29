# Proposal

## Why

The aurora moves so slowly that it reads as a still picture, and it stands completely still with a paused timer, under reduced motion and without WebGL. Focus is also silent, although many people concentrate better with a steady sound.

## What Changes

- The aurora flows about three times as fast, with waves of light running along the curtains and a shooting star now and then.
- It answers the learner: starting the timer and reaching its end send a surge of light across the sky; a ticked step or a known card sends a shooting star.
- A button in Focus and the quiz turns the motion on or off. Until it is used, the system's reduced motion setting decides.
- Starting the timer plays a short chime and an ambient sound: waterfall, birds, waves, rain, calm tones, a campfire, monsoon rain in a forest with its animals, a summer night, the aurora, a calm lake or mountains with eagles and hawks, with play/pause, next and mute. The end of the timer has a chime too.

Out of scope: recorded sounds, a volume control (the system has one), sounds in the quiz outside Focus.

## Capabilities

### New Capabilities

- `focus-sound`: chimes and ambient sounds in Focus.

### Modified Capabilities

- `focus-aurora`: pace, reactions and the motion switch.

## Impact

- **Web**: `FocusAurora`, `FocusScreen`, `FocusTimer`, `QuizScreen`, new sound modules, EN/DE copy including the storage texts.
- **Docs**: `AGENTS.md`, `README.md`.
- **Order**: builds on `dashboard-due-cards`. No change to the API or stored data; no new dependency.
