# Design

## Context

Notes are `LlmonMaterial` records with tags, pages, skills and roles, loaded by the views that show them. Focus is a full-screen dialog whose content is replaced by its finish step. Dates are the learner's local dates, sent by the browser and accepted within one day of the server's. Materials never reach the model.

## Goals / Non-Goals

**Goals:** adding a card costs a few seconds without leaving the keyboard; a quiz tests recall, not reading; the schedule needs no settings.

**Non-Goals:** a full flashcard application: decks with names, card types, tuning of intervals.

## Decisions

**Cards are records of their own, not a kind of material.** They have a schedule, are created in numbers and are never opened as a note. As materials they would fill the 2,000 notes and carry pages and tags they do not use.

**`term` and `description` in code, "Key" and "Description" on screen.** `key` already means the normalised name in llmon's records.

**One skill, taken from the session.** The learner asked for an experience; an entry in Profile is where something was used, not what it belongs to. So the skill groups the cards and the experience entry is an optional link.

**`POST /cards` takes a list, all or none.** Typing one card and pasting fifty use the same request, and a failed paste leaves nothing half done.

**The schedule is a box per card.** `box` 0 to 5 and a `due` date; the rule `reviewedCard` in shared:

| Answer | Card is due | Card is not due yet |
| --- | --- | --- |
| Knew it | next box, due after 1, 3, 7, 16 or 35 days | nothing changes |
| Again | box 0, due tomorrow | box 0, due tomorrow |

A new card is due at once. Because a card that is not due does not move up, the web can send every answer: a missed card known later in the same round stays due tomorrow, and practising early never pushes a card away. SM-2 and FSRS were considered; they need graded answers and a history to be better than this.

**The round lives in the browser.** `startRound` and `answerRound` are pure functions in shared, given the random source. Closing a quiz loses only the round, since each answer is stored when it is given. Answers are sent one after another, so two answers for one card cannot overtake each other.

**The hidden side is not on the page until it is revealed.** Blurring it would leave it readable for a screen reader or a search.

**The card is a button.** Space and Enter reveal it without a shortcut of our own; the arrow keys work while the quiz has the focus.

**In Materials the quiz is the same stage as Focus:** a full dialog, dark, with the aurora in the colour of the filtered skill.

**What is typed is not lost.** The card being typed lives in the Focus screen, so a quiz or the finish step does not clear it. Closing or finishing adds a complete card; an incomplete one is pointed at.

## Risks / Trade-offs

- [Paste guesses where a key ends] → The first of tab, spaced dash and colon with a space; lines without one stay in the field so that nothing is lost.
- [Learners can fool themselves with "Knew it"] → Accepted; typing answers would be slower and need fuzzy comparison.
- [Due cards are easy to forget] → Materials shows the number; a line on the Dashboard is a possible next step.

## Migration Plan

New collection, nothing to migrate. After a rollback the cards stay stored and unseen.
