# Spec Delta

## Purpose

The backgrounds of Focus and the quiz: places the learner can choose between while working.

## ADDED Requirements

### Requirement: Background themes

Focus and the quiz SHALL offer the backgrounds aurora, eagle mountains, monsoon forest, deep sea and campfire. The aurora SHALL be the default and stay as it is. Every background SHALL be drawn by llmon itself without a request to another service, and SHALL be hidden from assistive technology.

#### Scenario: First visit

- **WHEN** a learner who never chose a background opens Focus
- **THEN** the aurora shows

### Requirement: Eagle mountains

The mountains SHALL show huge peaks, a sun that moves with its light, and eagles and hawks that fly and beat their wings.

#### Scenario: Watching the sky

- **WHEN** the learner watches the mountains for some seconds
- **THEN** birds have moved and beaten their wings, and the light of the sun has changed

### Requirement: Monsoon forest

The forest SHALL show falling rain, trees with swaying leaves, and birds that fly between them.

#### Scenario: Rain

- **WHEN** the learner looks at the forest
- **THEN** rain falls in front of and behind the trees while birds pass

### Requirement: Deep sea

The deep sea SHALL show moving light and water, sea life, and a camera that glides forward over the seabed.

#### Scenario: Gliding

- **WHEN** the learner watches the deep sea for some seconds
- **THEN** the view has moved on over the seabed

### Requirement: Campfire

The campfire SHALL show a burning fire with sparks in a forest at night whose trees and ground it lights.

#### Scenario: Firelight

- **WHEN** the fire flickers
- **THEN** the light on the trees and the ground flickers with it

### Requirement: Switching the background

The header of Focus and the quiz SHALL name the current background and offer a button for the next one; the last SHALL be followed by the first. The choice SHALL be remembered in the browser.

#### Scenario: Next background

- **WHEN** the learner presses next at the aurora and opens Focus again later
- **THEN** the mountains show at once and also the next time

### Requirement: Backgrounds answer the learner

The new backgrounds SHALL follow the timer, ticked steps, known cards, the motion switch and reduced motion as the aurora does: a slow swell of light, a passing visitor, a dimmed and slowed picture while paused, and a still picture without motion. No reaction SHALL flash. Where the browser cannot draw a background, a glow in its colours SHALL show. Text in Focus SHALL keep a contrast of at least 4.5:1 over every background.

#### Scenario: Motion off

- **WHEN** the learner turns the motion off at the campfire
- **THEN** the fire stands still, also after switching to another background

#### Scenario: Timer started

- **WHEN** the learner starts the timer at the campfire
- **THEN** the fire flares up and settles again within a few seconds

### Requirement: Coloured controls

The control buttons in the header of Focus and the quiz SHALL use the role colours primary, secondary, tertiary, success and destructive, each control always the same one.

#### Scenario: Header of Focus

- **WHEN** the learner opens Focus
- **THEN** play, next sound, next background, motion and mute can be told apart by colour as well as by icon and name
