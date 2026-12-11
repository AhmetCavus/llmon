## 1. Shared contracts

- [x] 1.1 Add `shared/src/materials.ts` and export it from `index.ts`:
  - `MATERIAL_KINDS` (`note`) and `MATERIAL_LIMITS`;
  - `materialSchema`, `materialSaveSchema`, `materialAssignSchema`;
  - `tagKey` (the comparison of `skillKey`) and `mergeTags`, which drops duplicates and adopts the learner's existing spelling;
  - `filterMaterials`, which combines skill, role and tag.
- [x] 1.2 Add `shared/src/focusPaths.ts` with `FOCUS_PATH` (`/education/focus/<id>`), `focusPath(id)` and `materialsPath(filters)`. Add the `LlmonApi` methods: list, list by session, create, update, delete, assign.
- [x] 1.3 Tests in `shared/tests`:
  - tag keys and merging ("Exam" and "exam ", first spelling kept);
  - limits (label, text, 10 tags, tag length);
  - combined filters;
  - the focus path parsing.

## 2. Server

- [x] 2.1 Add `server/src/models/material.model.ts` (`LlmonMaterial`, indexes on owner and update time, and on owner and session) and add it to `OWNED_COLLECTIONS`.
- [x] 2.2 Add `server/src/materials/` with routes, controller, service and repository: list (optionally by session), create, update, delete and assign. The service checks session, skill and role ids against the learner's own records and keeps the 2,000 limit (`material_limit`). Mount it in `server/src/index.ts` behind `requireAccount`.
- [x] 2.3 Unlink on deletion: session removal (`unlinkSession`), skill deletion (`unlinkSkill`) and role deletion (`unlinkRole`), each from its own service through the materials repository.
- [x] 2.4 Tests in `server/tests/api.integration.ts`:
  - create, edit and delete a note with tags;
  - list by session;
  - assign to skills and roles;
  - a foreign skill, role or session id is refused;
  - another account's material reads as not found;
  - the limit is reached;
  - deleting a session, skill or role keeps the material and drops only the link;
  - account deletion removes materials (`owned.test.ts` covers the model).

## 3. Web: Focus

- [x] 3.1 Routing for Focus:
  - `isSignedInPath` and `viewOf` accept `FOCUS_PATH`;
  - `App` renders `EducationPage` with `FocusScreen` on top;
  - a session that is not open, not in this week or not found goes back to `/education` with a notice (replace).

  In `SessionRows`, add a Focus icon button (new `focus` glyph, `aria-label` and `title` "Focus: <title>") next to the edit button for open sessions only, without covering the time.
- [x] 3.2 Add a `full` variant to `Dialog`. Add `components/focus/FocusScreen.tsx`:
  - the session column: steps as a checklist, result, done-when check;
  - `FocusTimer`: count down, pause, resume, reset, "Time is up";
  - ticked steps and the timer kept in `sessionStorage` (`llmon.focus.<id>`);
  - two columns, stacked on narrow screens.
- [x] 3.3 Notes in Focus:
  - a list and an editor: "Add note" creates the note at once;
  - Save, and switching notes, saves it;
  - deleting asks for confirmation;
  - closing with unsaved changes asks for confirmation;
  - plain text with its line breaks.

  Add a shared `TagInput` with suggestions from the learner's tags (Enter or a comma adds a tag, Backspace removes the last).
- [x] 3.4 Finishing:
  - a step listing the session's materials (all ticked);
  - skills and roles pickers with the session's skill preselected;
  - "Session complete";
  - confirming runs assign, then the session update, then closes Focus and refreshes the week.

  The session dialog's delete confirmation says when the session's materials stay in Materials.

## 4. Web: Materials view

- [x] 4.1 Add `materials` to `WORKSPACE_VIEWS`, which gives the rail, the menu and key `5`. Add the `materials` glyph. Add `materials` to `ASSISTANT_PAGES` and `NAVIGATION_TARGETS`, with a page line and no records, in the web and the server prompt.
- [x] 4.2 Add `pages/MaterialsPage.tsx`:
  - a head with "Add note";
  - skill, role and tag filter chips from values in use, kept in the address;
  - the list (label, excerpt, tags, skills with `GoalDot`, roles, session and date);
  - an empty state with "Add note".

  Add `MaterialDialog` to edit the label, text, tags, skills and roles, and to delete. Add CSS in `app.css`, using role tokens only.
- [x] 4.3 Copy in both locales (equal keys):
  - `nav.materials`, `views.materials`, `focus.*`, `materials.*`;
  - the shortcut overview with Materials;
  - the assistant's greeting, suggestion and target for `materials`;
  - local intents for "materials" / "Materialien".

  Update the privacy text in `copy.legal`: notes, their labels, tags and links are stored and never sent to the model.

## 5. Docs and verification

- [x] 5.1 Update `AGENTS.md`:
  - five views and keys `1`–`5`;
  - the materials feature folder and the `LlmonMaterial` model in the `OWNED_COLLECTIONS` list;
  - Focus at `/education/focus/<id>`;
  - materials never reach the model.

  Update the README rows. Run Prettier.
- [x] 5.2 Browser pass against a throwaway `llmon_test_ui_*` database:
  - open Focus from the week, tick steps and reload;
  - timer;
  - add, edit, tag, delete notes, and close with unsaved changes;
  - finish with assign and complete;
  - Focus of a completed session is refused;
  - Materials filters by skill, role and tag, the address keeps them, edit and delete work;
  - deleting a skill keeps the note;
  - key `5`;
  - EN and DE, light and dark, phone width.
- [x] 5.3 Run `npm run check`, `npm test`, `npm run build`, `npm run test:database` and `npm run verify:infrastructure`.

## 6. Look and feel

- [x] 6.1 Animate the Focus background with ellma's radial fields in the session goal's colour and the secondary and tertiary roles; translucent panels; still under reduced motion.
- [x] 6.2 Static radial gradients on the other backgrounds: page, rail and dialogs. On the landing page, fade the showcase glow out inside its box and give the fruit masks a soft round fill.
- [x] 6.3 Button variants `secondary`, `tertiary`, `success` and `destructive` (with `--positive-ink`, `--negative-ink` and their edges); the delete buttons become `destructive`; Focus, Materials and the plan builder use the variants.
