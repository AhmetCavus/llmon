# Design

## Context

Model suggestions run as jobs on `modelJobs` with a schema-constrained answer, a `normalise…` function in `shared` and a dialog that stores only what the learner accepts (skill details, knowledge). The model is a text model the operator chooses; llmon cannot assume one that makes images. Cards have a colour (`cardColor`), and the quiz runs over the aurora.

## Goals / Non-Goals

**Goals:** a picture that carries the meaning of the card; useful without a model; nothing sent unasked. **Non-Goals:** decoration for every card, realistic images, adapting to a "learning type", for which there is no good evidence.

## Decisions

**The model describes, llmon draws.** A scene is data: a line and 1 to 4 parts, each a symbol from llmon's set with a count and a size, plus an arrangement (`row`, `stack`, `inside`, `around`, `flow`, `apart`) and a motion (`still`, `breathe`, `drift`, `circle`). Alternatives: SVG written by the model is third-party markup that must be sanitised and often looks broken; an image service costs money, sends cards to another company and needs its own model.

**One symbol set, drawn for llmon.** About 40 line symbols in the style of `Icon`, in everyday things rather than technical ones (pod, box, key, bridge, tree, clock, letter, lock, river …), because a scene translates something abstract into something familiar. Colours are the card's colour and neutral tones, so scenes fit the aurora in every goal colour.

**The line carries the idea, the picture supports it.** A line alone is a valid scene. The symbols cannot show everything, and then a good line is worth more than a wrong picture.

**Code decides what is shown.** `normaliseScenes` drops unknown symbols, limits counts, cuts nothing silently (a line over 120 characters drops the idea), removes repeated ideas and keeps at most 3. Without a usable idea the learner is told so.

**The request takes the text in the dialog,** so it works before the card is saved: key, description and the skill's name, which tells a Kubernetes pod from a pea pod. No experience entry, session or other card. Prompt and answer are not logged, and ideas live only in the job until one is accepted and the card is saved.

**In the quiz the scene comes with the answer.** Before, it could give the answer away. "Hint" shows it on request and changes nothing about the schedule: the learner judges their own answer. Like the hidden side, the scene is on the page only once shown.

**Motion follows the switch of the stage** in the quiz and the system's setting elsewhere.

**A trial comes before the interface.** The first task runs the prompt on ten cards the learner names and shows the drawn ideas on one page. If fewer than six cards get an idea they would keep, the symbol set or the approach is revised before anything else is built.

## Risks / Trade-offs

- [40 symbols are too few for some cards] → The line alone still works; the trial shows how often that happens.
- [A wrong picture teaches something wrong] → Nothing is stored without the learner choosing it.
- [Small local models give weak ideas] → The learner can write their own; the trial uses the operator's model.
- [The promise about cards gets weaker] → It is stated beside the button and in the privacy text, and the server has no other path from cards to the model.
