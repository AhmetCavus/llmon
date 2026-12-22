# Tasks

## 1. Several certifications

- [x] 1.1 Replace `certification` with `certifications` in `skillStrategySchema`, add `cleanCertifications` and `storedStrategy`, and adapt `pickCertification`. Verify with unit tests for order, blanks, duplicates, the limit of 5 and an older record.
- [x] 1.2 Read older records in the skills repository and write the new shape; update the model type. Verify with a database test that stores a skill in the old shape, reads it, saves it and reads the list.
- [x] 1.3 Name all certifications in the plan prompt, the assistant context and `planEval.ts`. Verify with prompt tests that the text for none and one is unchanged and that several are listed in order.

## 2. Header actions and steps

- [x] 2.1 Add `actions`, `steps` and `error` to `Dialog` with a sticky header, `DialogAction`, and the missing icons. Verify in the browser that header, steps and error stay visible while the content scrolls, in both themes and at 360 px.
- [x] 2.2 Add the wizard: steps that stay mounted, previous and next, direct access, the check that opens the step of the first invalid field, and Enter in new records. Verify in the browser with the scenarios of the `dialogs` spec, by pointer and keyboard.

## 3. Dialogs

- [x] 3.1 Move the skill dialog to steps, with a field for several certifications and accepted suggestions added to it. Verify in the browser: add, edit, duplicate name, an empty milestone on another step, two certifications.
- [x] 3.2 Move the role dialog to steps, opening Requirements after a draft. Verify in the browser with a stub model.
- [x] 3.3 Move the knowledge, experience, material and session dialogs to steps. Verify in the browser: add and edit each, an upload opens on Pages, and a wrong evidence link opens its step.
- [x] 3.4 Move the actions of the project, move-skill, plan builder, CV import and storage dialogs to the header, and show a goal's certifications in the plan builder. Verify in the browser that each action works and no dialog keeps an action footer.
- [x] 3.5 Add the copy in English and German. Verify with the equal-keys test and by opening the dialogs in German at 360 px.

## 4. Documentation and integration

- [x] 4.1 Describe header actions, steps and the certification list in `AGENTS.md`, and check `README.md` and the legal texts. Verify that they match the code.
- [x] 4.2 Re-record the landing tour clips that show a changed dialog, with a sample profile and a stub model. Verify in both themes that they match the app.
- [x] 4.3 Run `npm run check`, `npm test`, `npm run build` and `npm run test:database`. Verify that all pass.
