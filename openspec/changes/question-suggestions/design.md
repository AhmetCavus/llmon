# Design

## Context

Suggested memory lines already go to the assistant's agent as a job on `modelJobs`, outside any conversation, with a schema-constrained answer. Its answers are limited to 2,048 tokens. Questions belong to a skill, and a question with a false answer is checked strictly.

## Goals / Non-Goals

**Goals:** drafts that test understanding; as few wrong marks as possible; useful in Focus without leaving it. **Non-Goals:** a complete exam, or a guarantee that a draft is right.

## Decisions

**The same agent and queue as memory lines.** Five questions with four to five short answers fit the output limit. An unreadable or cut answer is asked for once more. More questions come from asking again.

**What questions are made from:** the skill's name, other names, levels and outcome, what the learner wants them to be about (up to 200 characters, not stored), the passages of the skill's documentation that fit (`findPassages`, at most 4 or 3,000 characters), and the texts of the skill's questions so none is repeated. No notes, cards, sessions or experience.

**What false answers are made from:** the question and answers on screen and the skill's name, so it works before the question is stored.

**A second look.** A wrong mark teaches a mistake, the worst thing this feature can do. After the drafts, a second request shows the agent only the questions with their answers in another order and asks which are correct. Code compares: a question stays only when both agree on every answer, a false answer only when the second look also calls it false. This costs one more request and may leave fewer than asked for. It catches slips, not a mistake the model makes twice, so the suggestions say that they need checking.

**Code decides what is shown** (`normaliseQuestionDrafts`, `normaliseFalseAnswers` in `shared`): lengths and counts of the existing limits, at least one correct and two false answers per drafted question, no repeated answer, no answer such as "all of the above", no question the skill already has (compared without case, spacing and accents).

**Accepting differs by place, like adding does.** In Focus an accepted question is stored at once. In the skill dialog it becomes a row and is stored with the skill. Accepted false answers become rows of the question. Drafts live only in the job and on the page.

**The language** is that of the question for false answers, and that of the interface for new questions.

**Without a model** the buttons are disabled and say why. At most 30 requests per hour and learner.

## Risks / Trade-offs

- [A wrong mark passes both looks] → Marks are visible before accepting, a note asks to check them, and everything stays editable. A trial over several skills counts wrong marks before the interface is built.
- [Reading a draft gives its answer away] → Accepted: the quiz mixes the answers, and repeating over days is what counts.
- [The promise that questions never leave llmon ends] → Only on request, said beside the button and in the privacy text.
- [The longest answer is often the correct one] → The prompt asks for answers of similar length and detail; the trial measures it.
