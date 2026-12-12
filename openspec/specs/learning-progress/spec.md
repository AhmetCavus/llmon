# Learning progress

## Purpose

Track finished sessions and the evidence they produce. Completed minutes, time by skill, session history and evidence notes.

## Requirements

### Requirement: Learning progress

llmon SHALL calculate completed learning time from finished sessions in the chosen period. A learner can attach evidence to the session where it was produced.

#### Scenario: Review the week

- **GIVEN** A 45-minute session has been completed.
- **WHEN** The learner opens the week containing that session.
- **THEN** The session contributes 45 minutes to the total and appears in the session history.

#### Scenario: Record an outcome

- **GIVEN** The learner has finished a working demo.
- **WHEN** They add a repository link or a note to the completed session.
- **THEN** The session retains its evidence for later review.

### Requirement: Progress periods

The Progress view SHALL show one period at a time: a week (Monday to Sunday in the learner's local time) or a calendar month. It SHALL open on the current week, offer Week and Month, and step to the previous or next period. It SHALL NOT step past the period that contains the learner's today. The shown period SHALL be named, for example "23 – 29 Nov 2026" or "November 2026".

#### Scenario: Open Progress

- **WHEN** the learner opens Progress
- **THEN** the current week is shown and the next-period control is disabled

#### Scenario: Look back

- **WHEN** the learner chooses Month and steps back once in December 2026
- **THEN** November 2026 is shown with the sessions dated in November

### Requirement: Period figures

For the shown period, Progress SHALL show three figures, each computed only from sessions dated in that period:

- **learning time:** the minutes of completed sessions, next to the minutes of all sessions;
- **sessions completed:** the number completed, next to the number of all sessions;
- **skills practised:** the number of goals with at least one completed session.

#### Scenario: Review the week

- **WHEN** the week has sessions of 45, 90 and 45 minutes and the first one is complete
- **THEN** Progress shows 45 min of 3 h, 1 of 3 sessions completed and 1 skill practised

#### Scenario: Empty period

- **WHEN** the shown period has no sessions
- **THEN** the figures show zero, and the history says there are no sessions in this period and suggests another week or month

### Requirement: Learning time chart

Progress SHALL chart completed against planned minutes for each day of a week, or for each Monday-to-Sunday week of a month, cut to the month's days. Each bar SHALL have a text label giving its completed and planned minutes, for assistive technology.

#### Scenario: Week chart

- **WHEN** a 60-minute session on Tuesday is complete and a 30-minute session on Thursday is not
- **THEN** Tuesday shows 60 of 60 minutes, Thursday 0 of 30 and the other days 0 of 0

### Requirement: Time by skill

Progress SHALL list each goal that has a session in the period, with its completed minutes and its share of the period's learning time, in the goal's colour. The list SHALL be ordered by completed minutes, the most first. Goals that are no longer Learning SHALL still be listed.

#### Scenario: Ranked goals

- **WHEN** Kotlin has 90 completed minutes and Rust 30 in the week
- **THEN** Kotlin is listed first at 75 % and Rust second at 25 %

### Requirement: Session history

Progress SHALL list the period's sessions with title, goal, day, start time, duration and state (Completed or Scheduled). Completed sessions SHALL come first, then all of them by date and time. Opening a completed session SHALL show its evidence. Opening a session that is not complete SHALL offer the Education Plan.

#### Scenario: History order

- **WHEN** a session on Monday is open and one on Wednesday is complete
- **THEN** the Wednesday session is listed first

### Requirement: Session evidence

A completed session SHALL be able to hold evidence:

- a note of up to 1,000 characters;
- an optional link, which must be an https address.

The learner SHALL be able to add, change or clear it for a completed session of any period. Evidence SHALL be refused for a session that is not complete. Reopening a session SHALL keep its evidence. llmon SHALL show the link and open it in a new tab, but SHALL NOT fetch it.

#### Scenario: Record an outcome

- **WHEN** the learner adds the note "Demo runs on Android" and a link to their repository to last week's completed session
- **THEN** both are kept and shown when the session is opened again

#### Scenario: Link that is not https

- **WHEN** the learner saves the link "http://example.com/demo"
- **THEN** llmon refuses it and names the field

#### Scenario: Session not complete

- **WHEN** evidence is sent for a session that is not complete
- **THEN** llmon refuses it and keeps the session unchanged

### Requirement: Past periods are read-only

Sessions of a past period SHALL be readable, but only their evidence SHALL be changeable. Adding and completing a session SHALL stay limited to the current week; moving, resizing, rewording or deleting one SHALL stay limited to the current and next week. A request for a period that starts after the learner's current period SHALL be refused.

#### Scenario: Past session

- **WHEN** the learner opens a completed session from three weeks ago in Progress
- **THEN** they can edit its evidence, but not its day, time, duration or state

#### Scenario: Future period

- **WHEN** a request asks for next month's sessions
- **THEN** llmon refuses it as invalid input

### Requirement: Progress for the assistant

On Progress, the assistant SHALL know the shown period, its figures and its time by skill, so it can answer questions about logged learning time. Progress SHALL offer the assistant no actions.

#### Scenario: Ask about logged time

- **WHEN** the learner asks the assistant on Progress how much time they have logged
- **THEN** the answer uses the shown period's completed minutes
