# Proposal

## Why

A certification goal names up to 5 certifications but not where they are described. The learner has to search again for the exam page with its content, price and booking each time they need it.

## What Changes

- **A link per certification.** Each certification of a strategic goal has a name and an optional https link. The skill dialog has a field for it beside the name.
- **Links can be opened.** The skill dialog opens a certification's link, and the plan builder shows a certification with a link as a link.
- **Links stay private to the learner.** llmon never fetches them and never sends them to the model.

Certifications stored before keep their names and have no link. The link is optional because existing certifications and llmon's suggestions have none.

Out of scope: links suggested by the model, which it could invent, and links on the certificates among a plan's resources, which have one already.

## Capabilities

### Modified Capabilities

- `skill-profile`: a certification of the strategic goal has a name and an optional link; an accepted suggestion comes without a link.
- `education-plan`: the plan preview links the certifications; the plan request holds only their names.

## Impact

- **Shared**: `skillStrategySchema` (`certifications` holds `{ name, url }` instead of names), `cleanCertifications`, `storedStrategy`, EN/DE copy including the privacy text.
- **Server**: skill model type, plan context, assistant context.
- **Web**: `CertificationsField`, `SkillDialog`, `PlanBuilderDialog`, `app.css`.
- **API**: **BREAKING** for clients that read or send `strategy.certifications`; llmon's own web app is the only one. No migration step and no new dependency.
- **Order**: builds on the change `dialog-wizards`, which is implemented but not archived; archive that one first.
