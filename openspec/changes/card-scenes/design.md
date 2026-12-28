# Design

## Context

Model suggestions run as jobs on `modelJobs` with a schema-constrained answer, a `normalise…` function in `shared` and a dialog that stores only what the learner accepts (skill details, knowledge). The model is a text model the operator chooses; llmon cannot assume one that makes images. Text models can draw simple pictures as vector shapes; how well depends on the model. Cards have a colour (`cardColor`), and the quiz runs over the aurora.

## Goals / Non-Goals

**Goals:** a picture that carries the meaning of the card; useful without a model; nothing sent unasked. **Non-Goals:** decoration for every card, realistic images, adapting to a "learning type", for which there is no good evidence.

## Decisions

**The model draws with shapes, as data.** A drawing is a list of up to 24 shapes on a 100 × 100 grid (circle, ellipse, rectangle, line, path) in up to 4 groups, each group with a calm motion (`still`, `breathe`, `drift`, `sway`, `circle`). So every card gets its own picture instead of one put together from a fixed set. Alternatives: a fixed symbol set is reliable, but soon looks the same and has nothing for many cards; an image service costs money, sends cards to another company and needs its own model.

**The assistant's agent draws, in small steps.** Requests go to the connection `assistant` in Yappai Host, outside any conversation: one for up to 3 ideas (a line and what to draw), then one per drawing. Each answer stays within the agent's output limit, and a drawing that fails costs only itself. When the agent gets subagents (its `peers`), it can hand drawing to one of them; the requests and the checks in llmon stay the same. Until then the assistant's own model draws.

**No markup from the model.** The answer is schema-constrained JSON, never SVG text. A path is accepted only when it consists of drawing commands and numbers. llmon creates the elements itself, so scripts, links, styles, images and text cannot get in.

**Colours are roles, not values:** `main`, `soft`, `deep`, `light`. llmon fills them from the card's colour, so a drawing fits both themes and the aurora, and follows when the card's colour changes.

**The learner's own idea can be drawn.** An image idea of one's own sticks best, so the learner can write the line and ask for a drawing of it, or say what to change about the one on screen, in up to 200 characters.

**The line carries the idea, the picture supports it.** A line alone is a valid scene. When a drawing fails its checks, the line stays.

**Code decides what is shown.** `normaliseScenes` drops shapes outside the grid's limits or with invalid values, drops a drawing with fewer than 2 valid shapes, drops an idea whose line is over 120 characters, removes repeated ideas and keeps at most 3. It cannot tell whether a drawing looks like what it should; the learner decides that. Without a usable idea the learner is told so.

**The request takes the text in the dialog,** so it works before the card is saved: key, description, the learner's own idea or wish, and the skill's name, which tells a Kubernetes pod from a pea pod. No experience entry, session or other card. Prompt and answer are not logged, and ideas live only in the job until one is accepted and the card is saved.

**In the quiz the scene comes with the answer.** Before, it could give the answer away. "Hint" shows it on request and changes nothing about the schedule: the learner judges their own answer. Like the hidden side, the scene is on the page only once shown.

**Motion follows the switch of the stage** in the quiz and the system's setting elsewhere.

**A trial comes before the interface.** The first task runs the prompts on ten example cards without personal data and shows the drawings on one page. If fewer than six cards get a picture they would keep, the approach or the model is reconsidered before anything else is built.

## Risks / Trade-offs

- [Drawings can look clumsy, above all from small local models] → The trial uses the operator's model; the learner sees every drawing before it is kept, can ask again, or keeps only the line.
- [A drawing takes longer than a text suggestion] → It runs as a job the learner can cancel, and the dialog stays usable.
- [A wrong picture teaches something wrong] → Nothing is stored without the learner choosing it.
- [The promise about cards gets weaker] → It is stated beside the button and in the privacy text, and the server has no other path from cards to the model.
