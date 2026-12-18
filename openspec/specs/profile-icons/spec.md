# profile-icons Specification

## Purpose

Gives roles, skills and knowledge one shared picture, a lemon, its wedges and their vitamins, so a learner recognises each concept at a glance, and defines what the icons show and when they move.

## Requirements

### Requirement: One icon per concept

A role SHALL be shown as a cut lemon with eight segments, a skill as a lemon wedge and a knowledge item as a vitamin drop, wherever one of them is shown with an icon. The whole fruit SHALL stand only for llmon itself in the workspace. The cut lemon SHALL NOT suggest a role's real number of requirements or its coverage.

#### Scenario: Skill goals in the rail

- **WHEN** a learner has the skill goals "Kubernetes" and "German"
- **THEN** the rail shows each with a wedge in its own colour, and the logo stays the whole fruit

### Requirement: Icons never stand alone

Every icon SHALL be decorative, next to the name or type it belongs to. The interface SHALL use the words role, skill and knowledge, and SHALL NOT call them lemon, wedge or vitamin. The picture MAY be explained once in an empty state.

#### Scenario: Screen reader

- **WHEN** a screen reader reads a row on the Knowledge page
- **THEN** it reads the name, type and state as text, and no icon

### Requirement: Icons show the state

The drop SHALL be an outline for To learn, half full for Learning and full for Applied. The wedge SHALL have its skill's colour. The role icon SHALL be neutral. A state SHALL always be readable without colour and without motion.

#### Scenario: State without colour

- **WHEN** the Knowledge page is seen in greyscale
- **THEN** the three states can be told apart by the drop's fill and by their text

### Requirement: Idle animation

An icon of 32 pixels or more SHALL make one calm movement of at most 2 seconds when it first appears, and then rest. Smaller icons SHALL be still. No icon SHALL move in an endless loop.

#### Scenario: A long list

- **WHEN** the learner opens the Knowledge page with 80 items
- **THEN** none of the drops in the list moves on its own

### Requirement: Selected animation

When a role, skill or item becomes the selected one, its icon SHALL move for at most 250 milliseconds and then keep a selected look until the selection ends.

#### Scenario: Open a skill from the rail

- **WHEN** the learner selects "Kubernetes" in the rail
- **THEN** its wedge moves once and keeps its selected look while that skill is open

### Requirement: Finished animation

When an item becomes Applied, a skill becomes Established or a target role becomes Ready, its icon SHALL play one finishing movement of at most 800 milliseconds. It SHALL play only for a change made while the workspace is open, and not for records that were finished when it loaded.

#### Scenario: Item applied

- **WHEN** the learner sets "Hilt" to Applied
- **THEN** its drop fills and shines once, and stays full

#### Scenario: Skill completes a role

- **WHEN** a skill's new level meets the last open must-have of a target role
- **THEN** the role's icon plays its finishing movement if it is on screen

#### Scenario: Reload

- **WHEN** the learner reloads a page with Applied items and Established skills
- **THEN** no finishing movement plays

### Requirement: Merged animation

When a saved change links an item to a skill or a role, or a skill to a role, the icon of the skill or role SHALL play one movement of at most 700 milliseconds in which the smaller part joins it. It SHALL play only after the link is saved. Removing a link SHALL NOT be animated.

#### Scenario: Link an item

- **WHEN** the learner links "Koin" to "Android Development" and saves
- **THEN** a drop joins the wedge of "Android Development" once

#### Scenario: Saving fails

- **WHEN** saving the link fails
- **THEN** nothing plays and the error is shown

### Requirement: Animations stay out of the way

Animations SHALL NOT delay an action, move other content, take focus or make a sound. Several icons changed by one action SHALL play together once. When one icon has two reasons to move, finished SHALL win over merged, and merged over selected.

#### Scenario: Several links at once

- **WHEN** the learner saves a skill with five new items
- **THEN** its wedge plays one merged movement, not five

### Requirement: Reduced motion

With the system setting for reduced motion, no icon SHALL move, and each SHALL show its final state at once.

#### Scenario: Reduced motion is on

- **WHEN** the learner prefers reduced motion and sets an item to Applied
- **THEN** the drop is full at once, without movement
