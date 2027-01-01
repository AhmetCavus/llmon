# Design

## Context

`useCards` loads all cards where they are shown. `QuizScreen` runs the quiz as a full-screen dialog over any page.

## Goals / Non-Goals

**Goals:** one glance, one click to the quiz. **Non-Goals:** another place to manage cards.

## Decisions

**The quiz opens over the Dashboard,** with all cards and the due ones chosen, instead of sending the learner to Materials first. A link leads to the Cards page.

**The cards are loaded with `useCards`.** A request for the number alone would be smaller, but the quiz needs the cards right after it, and the Dashboard does not wait for them.

**No line when there is nothing to do,** and none when the cards cannot be loaded: the Dashboard's own data matters more, and the Cards page reports the error.

## Risks / Trade-offs

- [The line appears a moment after the page] → Accepted; it stands above the figures and moves them once.
