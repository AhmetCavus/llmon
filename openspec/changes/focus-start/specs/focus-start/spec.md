# Focus start

## ADDED Requirements

### Requirement: Ways into Focus

The workspace SHALL offer "Start focus" in the side menu, in the top bar on narrow screens, on the Dashboard while there is a learning goal, and with the key `F`. Each learning goal in the side menu and the skill dialog of a stored learning goal SHALL offer it with that goal chosen. The skill dialog SHALL store its changes first. The Dashboard's next session SHALL offer Focus directly.

#### Scenario: From any page

- **WHEN** the learner presses `F` on the Materials page
- **THEN** the start dialog opens

#### Scenario: From a goal

- **WHEN** the learner chooses Focus beside "Kubernetes" in the side menu
- **THEN** the start dialog opens with "Kubernetes" chosen

#### Scenario: Next session

- **WHEN** the learner chooses Focus on the Dashboard's next session
- **THEN** that session opens in Focus without the dialog

#### Scenario: Skill dialog with a problem

- **WHEN** the learner chooses "Save and focus" while a required field is empty
- **THEN** the dialog shows the problem and Focus does not start

### Requirement: Start dialog

The dialog SHALL list the learning goals with one chosen: the given one, else the last one used, else the goal of the next session, else the first. For the chosen goal it SHALL offer an unfinished free focus, its open sessions of this week, and a free focus of 25, 45 or 60 minutes, in this order. Choosing one SHALL start it. Without a learning goal it SHALL say so and lead to adding a skill.

#### Scenario: Goal with a session

- **WHEN** the chosen goal has an open session this week
- **THEN** the session is offered before the free focus

#### Scenario: Goal without a session

- **WHEN** the chosen goal has no open session this week
- **THEN** 25, 45 and 60 minutes can be started

#### Scenario: No learning goal

- **WHEN** the learner has no learning goal
- **THEN** the dialog explains that Focus needs one and offers to add a skill

### Requirement: Free focus

A free focus SHALL open full screen at its own address with the goal, a running timer, notes, cards, the skill's Q&A, sound and backgrounds. Notes and cards made in it SHALL be linked to the goal's skill at once. A reload SHALL return to it. Leaving it unfinished SHALL pause the timer, record no session and keep it in the browser tab to be continued. An address whose skill is not a learning goal of the learner SHALL lead to the Dashboard with a notice.

#### Scenario: Start

- **WHEN** the learner starts 25 minutes for "Kubernetes"
- **THEN** Focus opens with the timer running down from 25 minutes

#### Scenario: Left and continued

- **WHEN** the learner closes a free focus after 10 minutes and later continues it from the dialog in the same tab
- **THEN** 15 minutes are left, and its notes and cards are shown

### Requirement: Recording a free focus

Finishing a free focus of at least 5 minutes SHALL record the time the timer ran, up to 480 minutes, as a completed session of today with a title the learner can change, unless the learner decides against it. Notes and cards made in it SHALL be linked to that session. A shorter one SHALL not be recorded, and the finish step SHALL say so. When recording fails, Focus SHALL stay open and say why.

#### Scenario: Recorded

- **WHEN** the learner finishes after 18 minutes of a 25-minute focus
- **THEN** Progress counts 18 minutes for the goal in one completed session

#### Scenario: Not counted

- **WHEN** the learner unticks counting the time and finishes
- **THEN** no session is stored and the notes stay in Materials

#### Scenario: Too short

- **WHEN** the learner finishes after 3 minutes
- **THEN** no session is stored and the finish step has said so

#### Scenario: Timer reset

- **WHEN** the timer ran 10 minutes, was reset and ran another 10
- **THEN** 20 minutes are recorded
