# Tasks

## 1. Aurora

- [ ] 1.1 Replace the shader in `FocusAurora.tsx` with marched curtains, a night sky and stars, and derive the colours from the goal's hue. Verify with screenshots for all ten goal colours and at two moments that it moves.
- [ ] 1.2 Lower the canvas size in steps when frames arrive late. Verify in the browser with a slow renderer that it goes down and stays there.

## 2. Focus

- [ ] 2.1 Add `useDarkStage` and use it in Focus. Verify in the browser with the light theme: open, close, reload.
- [ ] 2.2 Let more light through the panels and renew the still picture. Verify the text contrast, paused timer, reduced motion, no WebGL, and 360 px.

## 3. Documentation and integration

- [ ] 3.1 Update `AGENTS.md`. Verify that it matches the code.
- [ ] 3.2 Run `npm run check`, `npm test`, `npm run build` and `npm run test:database`. Verify that all pass.
