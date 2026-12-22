# Design

## Context

Every dialog renders through `components/Dialog.tsx` (a native `<dialog>` with a title and a close button) and ends in its own `<footer>` of text buttons. Forms rely on the browser's `required` and range checks. Several fields hold running work or unsaved rows in component state: the details and knowledge suggestions, the role draft, and documentation entries.

`strategy` is stored as a mixed value on `LlmonSkill`. The plan prompt was measured with `planEval.ts` for goals with one certification.

## Goals / Non-Goals

**Goals:** one implementation of header actions and of steps, used by all dialogs; no change to what saving does or to the order in which linked records are stored.

**Non-Goals:** a separate save per step, drafts that survive closing a dialog, and a different flow for adding than for editing.

## Decisions

**Actions are a prop of `Dialog`.** `actions` renders before the close button in a sticky header, and `DialogAction` is an icon button with a required label (accessible name and `title`). The submit action uses the `form` attribute, so the header stays outside the form and Enter still works. Alternative: portals from the form into the header; more machinery for the same result.

**Closing replaces Cancel.** Both did the same. Two crosses side by side would only raise the question of how they differ. Delete keeps its red role and its confirmation, and stands apart from Save.

**Steps are free, not gated.** Records are edited more often than created, so every step can be opened directly and Save works on each. Only Next checks the current step, as it is the guided way through a new record. In a new record Enter in a text field goes on to the next step until the last one; when editing, Enter saves, as today.

**All steps stay mounted; the others are `hidden`.** Unmounting would lose running suggestions and unsaved rows. The browser cannot focus an invalid field in a hidden step and then refuses to submit without a word, so the form uses `noValidate` and the wizard checks it: it opens the step of the first invalid field and reports it there. Checks the dialogs make themselves (documentation, wording, evidence, materials) open their step the same way.

**Steps per dialog:**

| Dialog | Steps |
| --- | --- |
| Skill | Basics (name, suggestions, other names, levels, status, colour) · Goal (outcome, milestones, strategic goal) · Knowledge (knowledge, documentation) · Evidence |
| Role | Basics · Suggestions (draft) · Requirements · Knowledge |
| Knowledge | Basics (name, type, state) · Note and links |
| Experience | Position · Work and skills |
| Material | Note · Pages · Tags and links; opens on Pages for an upload or a note with pages |
| Session | Session (what it is, completion, evidence) · Time (day, start, duration, priority) |

A finished role draft opens Requirements if the learner is still on Suggestions, because that is where its result is.

**`certifications` is an ordered list inside the strategic goal.** It belongs to the goal kind, and the order says which comes first. `cleanCertifications` trims, drops blanks and duplicates (without case) and the schema allows 5. Certifications as records of their own, each with a date, were considered; that is a larger concept nobody asked for yet.

**Older records are read, not migrated.** `storedStrategy` turns a stored `certification` into a one-entry list; the next save writes the new shape. Nothing runs at startup.

**The plan prompt changes only for several certifications.** With none or one, the request text is identical to today's, so its measurements stay valid. With more, one line lists them in order. The instructions, and the single suggestion of the plan and details tasks, stay as they are; accepting a detail suggestion appends it.

## Risks / Trade-offs

- [Icons alone are harder to recognise] → Familiar pictures, a tooltip, an accessible name, and the role colours for save and delete.
- [A tooltip does not show on touch] → Deleting and moving still ask or explain before they act.
- [A tab opened before the deployment does not know the list and would save the goal without certifications] → Accepted: it needs an edit of such a skill in the minutes between deployment and reload.
- [The landing tour shows the old dialogs] → Re-record it last.

## Migration Plan

Deploy API and web together, as usual. After a rollback, a skill saved with the new shape reads as a certification goal without a name; the list stays stored until that skill is saved again.
