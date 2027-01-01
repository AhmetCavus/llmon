# Proposal

## Why

The light behind Focus is meant to be an aurora but looks like a tinted gradient: three soft layers in dark shades of one colour, drawn small, moving very slowly, and mostly covered by the panels. In the light theme there is no night sky for it to shine in at all.

## What Changes

- **A real aurora.** Folded curtains of light with fine vertical rays, a bright lower edge and a long fade upwards, moving visibly, over a night sky with faint stars.
- **Living colours.** The lower edge has the session goal's colour; the light turns into a neighbouring hue higher up.
- **Focus is always dark.** Focus uses the dark theme whatever theme the learner chose. Their choice stays and is back when Focus closes.
- **More of it visible.** The panels let more light through while their text stays easy to read.
- **Adapts to the device.** Where drawing is too slow, the picture gets coarser. Paused timer, reduced motion and browsers that cannot draw it keep working as today.

Out of scope: learning cards and the quiz (the next change, `focus-cards`), sound, and porting the aurora to ellma.

## Capabilities

### New Capabilities

- `focus-aurora`: the background of Focus, its colours, its motion and when it holds still.

## Impact

- **Web**: `FocusAurora.tsx` (new shader, quality steps), `preferences.tsx` (a dark stage that does not change the learner's choice), `FocusScreen.tsx`, `app.css`.
- **ellma**: the shader was shared; llmon's is now ahead until it is ported.
- **Docs**: `AGENTS.md`.
- No change to the API, stored data or dependencies.
