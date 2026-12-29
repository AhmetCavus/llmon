# Design

## Context

The aurora is one WebGL shader with its own runner (`FocusAurora`). `useStage` holds the last cue and the motion choice. Panels cover the middle of a wide screen, so the picture lives in the margins, the gaps and the lower edge, and is seen whole during the quiz.

## Goals / Non-Goals

**Goals:** places that feel real and move at a glance, yet stay calm behind text. **Non-Goals:** a scene editor, realism at the cost of the frame rate.

## Decisions

**Every scene is a shader.** No files, licences or requests, any screen size, and the content security policy stays. Alternative: videos, which look more real but weigh tens of MB each and cannot answer the timer.

**The aurora is left alone.** The new scenes get their own runner (`scenes/runScene.ts`) with the same rules (frame rate, resolution steps, pace, cues), although some lines repeat. The learner asked for an unchanged aurora, and its file stays comparable with ellma's.

**One runner, four shaders.** A scene only defines `vec3 scene(vec2 p)` over shared noise, birds and output code. Shaders are loaded with the scene, not with the app, and compiled without blocking the page where the browser can.

**Birds are flat wings in space.** Each wing is two hinged panels hit by the view ray, so birds bank, turn and beat their wings in true perspective for little work.

**Cues keep their meaning.** `surge` is a slow swell of the scene's light: the sun, far lightning behind the clouds, the light from the surface, the fire. `meteor` is a visitor: a hawk, a bird, a shoal, a burst of sparks. Nothing flashes.

**Scenes keep their natural colours.** Only the aurora takes the goal's colour; a pink forest would not read as a forest.

**Next, not a list.** It works like the sound, which the learner already knows.

**Colours of the controls.** Play/pause is primary, next sound secondary, next background tertiary, motion success, mute destructive. Everywhere else the roles keep their meaning.

## Risks / Trade-offs

- [Marched scenes cost more than the aurora] → Bounded steps, and the resolution drops when frames arrive late.
- [Bright scenes behind text] → Contrast is measured at the peak of a surge.
- [Real graphics cards were not measured] → The step counts are kept near the aurora's.
