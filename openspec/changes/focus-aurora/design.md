# Design

## Context

`FocusAurora` draws one full-screen triangle with a WebGL fragment shader, at most 640 pixels on the long side and about 30 frames per second. Colours are read from the `--goal-*` tokens. The theme is `data-theme` on the root element, set by `PreferencesProvider`; the kit's stylesheets, which are copied unchanged, define their colours on `:root` only.

## Goals / Non-Goals

**Goals:** a background recognisable as an aurora at a glance, that does not make the text harder to read or the device slow.

**Non-Goals:** a setting for the effect, and a rendering library.

## Decisions

**The curtains are marched, not painted.** For each pixel the shader follows the view ray up through the height of the aurora and adds up the light of a pattern that is the same at every height. Folds, perspective and vertical rays follow from that, which layered gradients cannot give. The shader is written for llmon; known public ones carry licences that do not fit AGPL.

**Light adds up in linear colour** and is mapped to the screen at the end, so dense folds glow instead of becoming opaque.

**The goal's colour is the hue, not the exact value.** Lightness is fixed and a minimum of saturation is kept, so a slate goal still gives light. The hue turns by about 70 degrees with height, away from the muddy side: warm colours towards violet, the others towards blue and violet.

**Focus asks for a dark stage.** `useDarkStage` in `preferences.tsx` sets `data-theme` to dark while it is mounted and leaves the stored choice alone. Repeating the dark tokens on the dialog was considered; it would copy the kit's values and miss its light-only rules.

**Three sizes of the canvas.** It starts at 960 pixels on the long side. When frames keep arriving late it goes down to 640 and then to 420, and does not go up again while Focus is open, so it cannot swing between sizes.

**The still picture stays the fallback,** now a night sky with a glow in the goal's colour.

## Risks / Trade-offs

- [More work for the graphics chip] → Fewer pixels when slow, about 30 frames per second, none while paused, hidden or under reduced motion.
- [Moving light behind text distracts or lowers contrast] → Blurred, dark panels; measure the text contrast over the brightest light.
- [A learner who needs the light theme gets a dark Focus] → Accepted with the user's decision; contrast is kept at 4.5:1 or more.
