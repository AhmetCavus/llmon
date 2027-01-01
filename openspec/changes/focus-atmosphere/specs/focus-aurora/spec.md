# Spec Delta

## ADDED Requirements

### Requirement: Aurora answers the learner

Starting or resuming the timer and the end of the timer SHALL send one surge of light across the aurora. Ticking a step and knowing a quiz card SHALL send one shooting star. Without any action a shooting star SHALL pass now and then. No reaction SHALL flash.

#### Scenario: Start the timer

- **WHEN** the learner starts the timer
- **THEN** a brighter wave of light passes over the sky within a few seconds

#### Scenario: Tick a step

- **WHEN** the learner ticks a step
- **THEN** a shooting star crosses the sky; unticking it sends none

### Requirement: Motion switch

Focus and the quiz SHALL offer a button that turns the motion of the aurora on or off. The choice SHALL be remembered in the browser. Until the learner chooses, the motion SHALL be on unless the system asks for reduced motion.

#### Scenario: Motion despite reduced motion

- **WHEN** the system asks for reduced motion and the learner turns the motion on
- **THEN** the aurora moves, also after a reload

## MODIFIED Requirements

### Requirement: Aurora holds still

The aurora SHALL visibly move within a second. While a started timer is paused, it SHALL dim and flow more slowly. With the motion turned off it SHALL hold still and show no reactions. It SHALL draw nothing in a hidden tab. Where the browser cannot draw it, a night sky with a slowly drifting glow in the goal's colour SHALL show instead. When the device draws it too slowly, llmon SHALL lower the resolution of the aurora.

#### Scenario: Timer paused

- **WHEN** the learner pauses the running timer
- **THEN** the aurora dims and slows down, and goes on as before when the timer resumes

#### Scenario: Reduced motion

- **WHEN** the learner's system asks for reduced motion and the learner has not chosen otherwise
- **THEN** the aurora is shown as a still picture

#### Scenario: No WebGL

- **WHEN** the browser cannot draw the aurora
- **THEN** Focus shows the night sky with the drifting glow, and everything else works
