# Design

## Context

Questions are stored inside `LlmonCard`, share the card's date, and are asked one per round. Cards and their round are in the browser; each answer is stored when it is given.

## Goals / Non-Goals

**Goals:** one purpose per record; every question has its own date; writing questions in Focus without leaving it. **Non-Goals:** linking a question to an experience entry, a session or a card.

## Decisions

**A question is a record** in `LlmonQuestion`: `text`, `answers: [{ text, correct }]`, `skillId`, `box`, `due`. At most 5,000 per learner; the limit protects the data and is far above normal use. The rule that kept a card due until all of its questions were known goes away, because nothing is shared any more.

**Only the skill is linked.** A session always has a skill, so Focus needs no other link, and the same list shows in Focus, in the skill dialog and in Materials. `skillId` can be empty: deleting a skill keeps its questions, as it keeps cards.

**One schedule and one round for both.** `shared/src/repetition.ts` holds the intervals, `reviewed` and the round; cards and questions use them. In the web `components/practice/` holds the setup, the turns and the result, which cards and questions fill with their own texts.

**In Focus** a question is typed in place, like a card. The answers appear once the question has a text, so the section stays short. `FocusScreen` keeps what is typed, and closing stores it or asks. The five newest questions show until the learner asks for all.

**In the skill dialog** the changes are stored after the skill, question by question, like its documentation. What fails keeps its text and says why. The quiz there asks the stored questions; unsaved changes are not in it, and the step says so.

**Moving stored questions** runs when the API starts, after the indexes. A question's new id is computed from the card's id and its old one and it is inserted only when missing; the card's field is removed after that. A start that was interrupted can run again without doubles. The date is the day the card was made, so the question is due everywhere.

**Key and description no longer follow an answer.** They were the explanation while the question was part of the card. The marked answers stay.

## Risks / Trade-offs

- [The skill dialog has five steps] → All can be opened directly, and the narrow layout shows the current one.
- [An old web app with a new API cannot read cards] → API and web are deployed together, as always.
