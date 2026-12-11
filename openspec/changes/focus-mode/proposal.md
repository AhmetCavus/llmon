# Proposal

## Why

A planned session says what to do, but llmon offers no place to do it. Learners keep their notes elsewhere, so what they learn never comes back to the skills and roles it belongs to. A focused screen for one session, with notes that end up sorted by skill and role, makes the plan something to work through and keeps the results findable later.

## What Changes

- **Focus:**
  - each open session in the week gets a "Focus" icon button next to its edit button;
  - it opens a full-screen layer over the workspace at its own address;
  - the layer shows the session's goal, steps as a checklist, result and done-when check, and an optional timer for the session's length.
- **Notes in Focus:** the learner creates, edits and deletes notes while working. Each note has a label (its title), text and tags: reusable words to filter by, such as "exam" or "idea".
- **Finishing a focus:** the learner assigns the session's materials to skills and roles; the session's own skill is preselected. They can mark the session complete in the same step.
- **Materials view:**
  - a fifth workspace view, Materials (key `5`), lists every material;
  - it filters by skill, role and tag;
  - each material can be opened, edited (label, text, tags, skills, roles) and deleted;
  - notes can also be added here, without a session.
- **Records and deletion:**
  - materials are a new record per learner, kept when their session, skill or role is deleted (only the link goes);
  - they are removed with the learner's account;
  - they are never sent to the model.
- The privacy text names the stored notes.

Out of scope:

- pictures, camera and screen snapshots, and voice recordings: the follow-up change `focus-media` adds them as further kinds of material, with file storage, quotas and their own privacy texts;
- the assistant reading or creating materials;
- sharing materials with other people.

## Capabilities

### New Capabilities

- `learning-materials`: notes the learner keeps, with labels, tags and links to sessions, skills and roles. It covers the Focus screen they are made in and the Materials view that finds them again.

### Modified Capabilities

- `workspace`:
  - navigation gains Materials as the fifth view with key `5`;
  - the shortcut overview lists it.
- `education-plan`:
  - the week's session rows offer Focus;
  - deleting a session keeps its materials.

## Impact

- **Shared:** `shared/src/materials.ts` (contracts, limits, tag normalisation, filters); EN and DE copy; `LlmonApi` methods.
- **Server:**
  - a new feature folder `server/src/materials/` (routes → controller → service → repository);
  - a `LlmonMaterial` model added to `OWNED_COLLECTIONS`;
  - skill, role and session deletion unlink materials.
- **Web:**
  - `pages/MaterialsPage.tsx`;
  - a `FocusScreen` over the shell (`components/focus/`);
  - `WORKSPACE_VIEWS`, the rail and keys;
  - the session rows;
  - the assistant's page list gains `materials`, as a navigation target only.
- **Legal and docs:** `copy.legal` privacy text, `AGENTS.md` and `README.md`.
- **Order:** `profile-area-tabs` changes the same workspace requirement, so it should be archived first.
