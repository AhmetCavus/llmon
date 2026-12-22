# Proposal

## Why

The dialogs that add and edit records have grown: the skill dialog alone shows 13 fields and lists in one scrolling column, and its Save button sits below all of them. A skill's strategic goal can also name only one certification, although learners often work toward several, such as an associate and then a professional exam.

## What Changes

- **Actions at the top.** A dialog's own actions (save, delete, move, start, add to week) move from the footer to the header, which stays visible while the dialog scrolls. They are icon buttons with their name as accessible name and tooltip. The separate Cancel button goes; the close button does the same. Errors show at the top, next to the actions.
- **Wizard for records.** The skill, role, knowledge, experience, material and session dialogs split their inputs into named steps. The learner can go back and forward or straight to any step, and can save from every step.
- **Several certifications.** A certification goal holds an ordered list of up to 5 certifications instead of one name. Plans, the assistant and suggestions use the list. Certifications stored before stay as the first entry.

Out of scope: buttons inside a dialog's content (add a milestone, accept a suggestion), action buttons on pages, which are at the top already, and Focus. The project dialog has three fields and gets no steps; the plan builder and the CV import already run in stages and only get the new header actions.

## Capabilities

### New Capabilities

- `dialogs`: how dialogs present their actions, and how dialogs that add or edit a record are divided into steps.

### Modified Capabilities

- `skill-profile`: a certification goal names up to 5 certifications; an accepted suggestion adds to the list.
- `education-plan`: a plan request names every certification of the goal; adopting a suggestion stores it as the first.

## Impact

- **Shared**: `skillStrategySchema` (`certification` becomes `certifications`), reading of older records, `pickCertification`, EN/DE copy.
- **Server**: skill model and repository, plan prompt, assistant context, `planEval.ts`.
- **Web**: `Dialog`, a new `Wizard`, every dialog with a footer, new icons, `app.css`.
- **API**: **BREAKING** for clients that read or send `strategy.certification`; llmon's own web app is the only one. No data migration step and no new dependency.
- **Docs**: `AGENTS.md`, `README.md` where it names the fields, and the landing tour, which shows these dialogs.
