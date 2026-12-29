# Proposal

## Why

Focus has one background, the aurora. People settle into work in different places, and the ambient sounds already offer mountains, a rainy forest and a campfire without a picture to go with them.

## What Changes

- Four new animated backgrounds for Focus and the quiz, beside the unchanged aurora:
  - **Eagle mountains**: huge peaks over a sea of clouds, a rising sun with moving light, eagles and hawks that circle and beat their wings.
  - **Monsoon forest**: rain falling between tall trees and swaying leaves, mist, and colourful birds that fly through.
  - **Deep sea**: a camera that glides over the seabed, moving light from the surface, fish and jellyfish.
  - **Campfire**: a fire with sparks and smoke that lights the trees of a night forest.
- The background is switched like the sound: its name and a next button in the header. The choice is remembered in the browser.
- The new backgrounds answer the learner, pause and hold still as the aurora does.
- The control buttons in the header of Focus and the quiz use the role colours: primary, secondary, tertiary, success and destructive.

Out of scope: a change to the aurora, videos or images, a sound that follows the background.

## Capabilities

### New Capabilities

- `focus-themes`: the backgrounds of Focus, switching them and the colours of the controls.

### Modified Capabilities

None; the aurora keeps its requirements.

## Impact

- **Web**: new `components/focus/scenes/`, `useStage`, `FocusScreen`, `QuizScreen`, `SoundControls`, `DialogAction`, styles, EN/DE copy including the storage texts.
- **Docs**: `AGENTS.md`, `README.md`.
- **Order**: builds on `card-scenes`. No change to the API or stored data; no new dependency.
