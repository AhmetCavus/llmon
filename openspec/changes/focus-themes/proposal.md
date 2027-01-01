# Proposal

## Why

Focus has one background, the aurora. People settle into work in different places, and the ambient sounds already offer mountains, a rainy forest and a campfire without a picture to go with them.

## What Changes

- Four new backgrounds for Focus and the quiz, beside the unchanged aurora. Each is a film that looks like real footage and loops without a visible seam:
  - **Eagle mountains**: huge peaks over a sea of clouds, the morning sun on the ridge, a golden eagle and hawks that circle and beat their wings.
  - **Monsoon forest**: rain falling between tall trees and swaying leaves, mist, and colourful birds that fly through.
  - **Deep sea**: a camera that glides forward along a reef without end, with light from the surface, a school of fish, a manta ray and jellyfish.
  - **Campfire**: a fire with sparks and smoke that lights the trees of a night forest.
- The background is switched like the sound: its name and a next button in the header. The choice is remembered in the browser.
- Choosing a background in Focus also starts the sound that belongs to it; the next sound can still be chosen on its own.
- The campfire and the monsoon forest get sounds of natural recordings in place of the computed ones, and the deep sea a sound of its own. Single calls come at random, and the computed sounds, such as the eagle mountains, go on without repeating.
- The new backgrounds answer the learner, dim while paused and hold still as the aurora does, and name the model that made them.
- The control buttons in the header of Focus and the quiz use the role colours: primary, secondary, tertiary, success and destructive.

The films are generated with Kling 4.5 through Magnific and are not part of the public repository; neither are the three recordings, mixed from effects generated with ElevenLabs. An installation without the films offers the aurora alone.

Out of scope: a change to the aurora, films uploaded by learners.

## Capabilities

### New Capabilities

- `focus-themes`: the backgrounds of Focus, switching them and the colours of the controls.

### Modified Capabilities

None; the aurora keeps its requirements.

## Impact

- **Web**: new `FocusFilm`, `films.ts` and the ignored folder `web/src/assets/films/`, `useStage`, `useFocusSound`, `FocusScreen`, `QuizScreen`, `SoundControls`, `DialogAction`, styles, EN/DE copy including the storage texts.
- **Docs**: `AGENTS.md`, `README.md`.
- **Order**: builds on `card-scenes`. No change to the API or stored data; no new dependency.
