# Design

## Context

Cards are stored in `LlmonCard` and loaded together. The schedule is `reviewedCard`, a round lives in the browser, and every answer is stored when it is given.

## Goals / Non-Goals

**Goals:** collecting questions quickly; a check nobody has to grade; every question of a card comes up. **Non-Goals:** exam simulation with time and score; a date of its own for each question.

## Decisions

**Questions are part of the card:** `questions: [{ id, text, answers: [{ text, correct }], state }]`. They are always read, saved and deleted with it. A save without `questions` leaves them as they are; with them, a known id keeps its state.

**The marks decide the kind.** At least one answer must be correct. With a false one it is a choice, without one an open question. No type to pick.

**`state` is `open`, `missed` or `known`, and says where the card is in its current pass.** `box` counts passes instead of single answers: while a question is not known, the card stays in its box and is due the next day; when all are known, it moves up and all are open again. With one question this is today's schedule. The alternative, moving up with every answer, would push a card with ten questions to 35 days before half of them were asked. A date per question would make "3 cards due" mean something else.

**A question missed today stays missed,** also when it is known later in the round, as with cards: a missed card is due tomorrow, and knowing a card that is not due does not clear a miss. An open question known early does count as asked, so practising ahead makes progress.

**The next question** (`nextQuestion`) is a missed one, then an open one in the card's order, then any at random. When the card is not due, open ones come before missed ones, so further practice on the same day brings new questions.

**The check is strict and final.** Partial credit would need a grade the schedule does not have. The quiz says when several answers are correct. The answer is stored at the check, so leaving on the explanation loses nothing.

**Nothing is given away.** Before the check the page holds neither the key, the description nor which answers are correct. Answers are shuffled each time, so their position is not learned.

**Storing an answer** changes only the schedule and the one state, not the whole list, so it cannot undo an edit made in another tab. An unknown question id is refused.

**In the dialog one question is open at a time,** the others are one line each, so 100 questions stay usable. Enter goes on to the next answer. Empty answers and questions are dropped when saving.

## Risks / Trade-offs

- [Cards are loaded together and could become large] → Limits per card and text; typical questions add a few hundred bytes each.
- [A card with many questions is due for many days in a row] → That is one question a day, and the quiz says why.
