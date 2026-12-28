# Design

## Context

`strategy` is a mixed value on `LlmonSkill`. It has had two shapes: one `certification` name, then a list of names in `certifications`. `storedStrategy` reads the first as the second. Evidence links already follow a rule for https links (`httpsUrl`). The plan prompt was measured with names only.

## Goals / Non-Goals

**Goals:** one link per certification, entered, kept and opened by the learner.

**Non-Goals:** checking that a link works, reading the page behind it, and suggesting links.

## Decisions

**A certification becomes `{ name, url }`.** Name and link move and are removed together. A second list of links beside the names was considered; it would keep the old shape readable, but the two lists could get out of step.

**The link is optional, the name is not.** An empty link is stored as `""`, like an evidence link. A row without name and link is dropped, as today. A link without a name is refused instead of dropped, so nothing the learner typed disappears without a word.

**The rule for evidence links applies.** https only, a host with a dot, no credentials, at most 500 characters. The rule moves into one schema that evidence and certifications share.

**A repeated name keeps the first entry,** and takes the link of the repetition if it has none itself.

**The dialog reports a wrong link through the field's own validity.** The wizard then opens the Goal step and points at the field, as for every other invalid field.

**Older records are read, not migrated.** `storedStrategy` turns names into entries without a link; the next save writes the new shape.

**The model gets names only.** The plans service and the assistant context take the names from the entries, so the prompt text and its measurements stay valid.

## Risks / Trade-offs

- [A tab opened before the deployment cannot read a certification goal in the new shape] → Accepted: a reload fixes it.
- [After a rollback the previous version cannot read goals saved in the new shape, and the skill list fails for those learners] → Roll forward, or turn the entries back into names before a rollback.
- [Two inputs per row are tight at 360 px] → The link goes below the name in every width.

## Migration Plan

Deploy API and web together, as usual. Nothing runs at startup.
