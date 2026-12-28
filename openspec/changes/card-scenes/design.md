# Design

## Context

Model suggestions run as jobs on `modelJobs` with a schema-constrained answer, a `normalise…` function in `shared` and a dialog that stores only what the learner accepts. The assistant answers through the connection `assistant` in Yappai Host, with its own model and an output limit of 2,048 tokens.

## Goals / Non-Goals

**Goals:** a line that carries the point of the card; useful without a model; nothing sent unasked. **Non-Goals:** adapting to a "learning type", for which there is no good evidence.

## Decisions

**Stored as `scene: { line }`,** null without one, so a drawing can join later without a migration. A save without `scene` leaves it as it is.

**The assistant's agent suggests, outside any conversation.** When it gets subagents it can hand the task to one of them; the request and the checks in llmon stay the same.

**The learner checks the facts.** In the trial one idea said that pressing a light switch again changes nothing. The prompt asks for comparisons that are literally true, but code cannot verify that, so the ideas are marked as suggestions and stay editable.

**The request takes the text in the dialog,** so it works before the card is saved: key, description and the skill's name, which tells a Kubernetes pod from a pea pod. The server looks the name up from the skill's id. No experience entry, session or other card. Prompt and answer are not logged, and ideas live only in the job until one is accepted and the card is saved.

**In the quiz the line comes with the answer.** Before, it could give the answer away. "Hint" shows it on request and changes nothing about the schedule: the learner judges their own answer. Like the hidden side, it is on the page only once shown.

**The fast entry in Focus stays as it is.** A line is added in the card's dialog, one click away in the list.

## Risks / Trade-offs

- [The promise about cards gets weaker] → It is stated beside the button and in the privacy text, and the server has no other path from cards to the model.
- [An answer sometimes hits the agent's output limit] → The request is tried once more before it fails.
