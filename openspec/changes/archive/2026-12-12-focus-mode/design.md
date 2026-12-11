# Design

## Context

- **Sessions and steps.** Sessions (`server/src/sessions/`, `shared/src/plans.ts`) carry steps, a deliverable and a done-when check. `SessionRows` lists them in the Education Plan with one button per row; `edit-planned-sessions` turns that button into an edit icon. Completing a session goes through `PUT /sessions/:id` with the session's own time fields, as `EducationPage` does.
- **Views and the rail.** The views live in `WORKSPACE_VIEWS` (`web/src/lib/router.ts`); the rail, the menu and keys `1`–`4` follow it. `isSignedInPath` decides which addresses need a session and are restored after sign-in.
- **Dialogs.** `Dialog` (`components/Dialog.tsx`) is a modal `<dialog>` that closes only on Esc, its close button or its own actions, and makes the page behind it inert.
- **Records.** Every record is per learner: `ownedRecord` for lookups, and `OWNED_COLLECTIONS` for account deletion, with a test that fails for a missing model. Skill and role deletion already clean up links (roles unlink a deleted skill).
- **Names.** `shared` already compares skill names without case, spacing or accents (`skillKey` in `shared/src/skills.ts`); `tagKey` uses the same comparison.

## Goals / Non-Goals

**Goals:**

- A full-screen Focus for one open session of this week, reachable by address and restored after reload.
- Notes with a label, text and tags, saved as the learner works, linked to the session, and assigned to skills and roles at the end.
- A Materials view with skill, role and tag filters kept in the address.
- A record shape that `focus-media` can extend with pictures and recordings without a migration.

**Non-Goals:**

- Pictures, snapshots, recordings and file storage (`focus-media`).
- The assistant inside Focus, or materials as assistant context.
- Sharing, exporting or rich-text formatting.
- Storing ticked steps or the timer on the server.

## Decisions

### 1. The `LlmonMaterial` record

`server/src/models/material.model.ts` holds these fields:

- `ownerId`;
- `kind` (`"note"`; `MATERIAL_KINDS` in shared, which `focus-media` extends);
- `label`;
- `text`;
- `tags` (`{ name, key }[]`);
- `sessionId | null`;
- `skillIds[]`, `roleIds[]`;
- `createdAt`, `updatedAt`.

It has indexes on `{ownerId, updatedAt}` and `{ownerId, sessionId}`, and it is added to `OWNED_COLLECTIONS`.

A tag keeps the learner's first spelling as `name`. `key` is the normalised form used for uniqueness and filtering. Adding a tag whose key the learner already uses anywhere adopts the existing spelling, so "Exam" stays "Exam" everywhere.

The limits go into `MATERIAL_LIMITS` (shared):

- label: 120 characters;
- text: 10,000 characters;
- tags: 10 per material, 30 characters each;
- materials: 2,000 per learner.

_Alternative:_ a separate tag collection. Rejected: tags have no data of their own, and the learner's tag list is the distinct keys of their materials.

### 2. The `materials` feature, layered as usual

`server/src/materials/` has routes → controller → service → repository. The routes:

- `GET /materials`: all of the learner's materials, newest first. With at most 2,000 per learner, the web filters them itself.
- `GET /materials?sessionId=<id>`: the materials of one session, for Focus.
- `POST /materials`, `PUT /materials/:id`, `DELETE /materials/:id`.
- `POST /materials/assign` (`{ ids, skillIds, roleIds }`): adds the given skills and roles to several materials at once, for finishing a focus.

The service checks every `sessionId`, `skillId` and `roleId` against the learner's own records, through the sessions, skills and roles repositories. A foreign or unknown id reads as `invalid_input`. Each material also carries `session` (`{ title, date }` or null), read by the service from the sessions repository, so the Materials view can name sessions outside the current week. Contracts live in `shared/src/materials.ts`: `materialSchema`, `materialSaveSchema`, `materialAssignSchema`, `tagKey`, and `filterMaterials(materials, { skillId, roleId, tag })`, which applies the filters together.

### 3. Deletions unlink

Each deletion unlinks materials through the materials repository (`unlinkSession`, `unlinkSkill`, `unlinkRole`); the material itself stays:

- `sessions.service.remove` sets their `sessionId` to null;
- skill deletion pulls the skill from `skillIds`, and unlinks the materials of the sessions it removes with the skill (`removeForSkill` returns their ids);
- role deletion pulls the role from `roleIds`.

These are service-to-repository calls, as roles already do for skills. Account deletion is covered by `OWNED_COLLECTIONS`.

### 4. Focus is an address over the Education Plan

Focus lives at `/education/focus/<sessionId>` (`FOCUS_PATH` in `shared/src/focusPaths.ts`, next to the profile path rules):

- `isSignedInPath` accepts it, so a signed-out visit returns there after sign-in;
- `viewOf` maps it to `education`, so the rail keeps the Education Plan current;
- `App` renders `EducationPage` with `FocusScreen` on top.

`FocusScreen` uses `Dialog` with a new `full` variant (the whole viewport, no margins), which gives Esc, the close button, a focus trap and an inert page behind it. Closing it navigates back to `/education`.

If the session is not open, not in this week, or not the learner's, Focus does not open. llmon goes back to `/education` with the notice "This session cannot be opened in Focus", using `replace` so Back does not loop.

The assistant's dock is not hosted in Focus: Focus is meant to be quiet, and materials are not assistant context in this version.

_Alternative:_ a Focus page of its own, without the Education Plan behind it. Rejected: the request is a layer over the shell, and closing it should return to where the learner was.

### 5. Focus layout and tab-only state

Two columns, stacked on narrow screens:

- **The session:** goal tag, title, outcome, steps as checkboxes with their minutes, result, done-when check, and the timer.
- **Notes:** a list and an editor.

The ticked steps and the timer (`remaining`, `running`, `endsAt`) are kept in `sessionStorage` under `llmon.focus.<sessionId>`. A reload restores them, and nothing about them reaches the server. The timer counts down from the session's minutes, can pause, resume and reset, and shows "Time is up" at zero; it plays no sound.

### 6. Notes save as they are made

- "Add note" creates the note at once, with a label ("Note" plus the time, editable), and opens it in the editor.
- The editor saves when the learner chooses Save, and also when they switch to another note.
- Closing Focus saves the open note too; it asks for confirmation (`confirmAction`) only when the note cannot be saved, such as with an empty label, so closing loses nothing.
- Deleting a note always asks.

Text is plain text: it is shown with its line breaks and never as HTML or Markdown.

A tag field (`TagInput`) offers the learner's existing tags whose key starts with what they type. Enter or a comma adds a tag, and Backspace on an empty field removes the last one. Focus and Materials share it.

### 7. Finishing

"Finish" opens a step inside Focus:

- the session's materials, each with a checkbox (all ticked);
- a skills picker and a roles picker, with the session's skill preselected;
- "Session complete", unticked, so finishing never completes a session by accident.

Confirming calls `POST /materials/assign` for the ticked materials, then, if asked, completes the session through the existing session update. Focus then closes and the week refreshes. With nothing ticked and no completion, finishing just closes.

### 8. Materials, the fifth view

`WORKSPACE_VIEWS` becomes `dashboard, profile, education, progress, materials`, which gives the rail, the menu and key `5` for free. The rail needs a `materials` glyph (a stacked-pages icon) in `Icon.tsx`.

`MaterialsPage` shows:

- **Head:** a title, a lead and "Add note".
- **Filters:** chips for skill, role and tag. Chips show only values that occur in the learner's materials; skills and roles show their names, and skills their goal colour through `GoalDot`. The chosen filters are written to the address (`?skill=&role=&tag=`).
- **List:** label, a two-line excerpt, tags, assigned skills and roles, and the session's title with its date when there is one.
- **Opening an item:** `MaterialDialog`, which edits the label, text, tags, skills and roles, and deletes the item.

`ASSISTANT_PAGES` and `NAVIGATION_TARGETS` gain `materials`, so the assistant can open the view. Its page context is a single line saying what the page is, with no records.

### 9. Copy, legal text and shortcuts

- New EN and DE copy: `nav.materials`, `views.materials`, `focus.*`, `materials.*`.
- The privacy text's list of stored learning content gains notes, with their labels, tags and links, and states that they are not sent to the model.
- The shortcut overview reads "Dashboard, Profile, Education Plan, Progress, Materials".

### 10. Ambient light and coloured buttons

Focus moves ellma's ambient light into llmon: six radial fields drift over a slowly turning conic wash, in the session goal's colour and the secondary and tertiary roles, behind translucent, blurred panels. It stops under reduced motion. Every other background (page, rail, dialogs) gets static radial washes of the secondary and tertiary roles instead.

Buttons gain role variants filled in their role colour: `secondary`, `tertiary`, `success` and `destructive`, beside `primary`. The outlined `danger` delete buttons become `destructive`. In Focus, "Add note" and the timer are secondary, deleting a note is destructive, and finishing is success when it completes the session. The plan builder's revise button is tertiary, since it asks the model.

## Risks / Trade-offs

- [Filtering in the browser stops scaling] → the 2,000 cap keeps the list small, a few hundred KB at most. If it grows, `GET /materials` can take the same filters without changing the contract.
- [Two tabs edit the same note] → the last save wins, as for other records. Notes are personal, so a conflict is unlikely.
- [Ticked steps are lost in a new tab or device] → accepted for this version; they are working state, not a record. A later change can store them on the session.
- [Five views crowd the phone menu] → the menu is a list, and five entries fit.
- [Profile and this change both modify "Workspace navigation"] → archive `profile-area-tabs` first; this delta is written on its text.

## Migration Plan

This is a new collection, with no migration. Deploy the server and the web together: an older web build never calls `/materials`, and the new route is behind `requireAccount` like every other route. To roll back, deploy the previous build; stored materials stay until the change returns or the account is deleted.

## Open Questions

None. `focus-media` decides the storage for pictures and recordings.
