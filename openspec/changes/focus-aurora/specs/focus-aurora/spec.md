# Spec Delta

## Purpose

The background of Focus: an aurora in the colour of the session's goal that sets a calm mood without disturbing the work in front of it.

## ADDED Requirements

### Requirement: Aurora behind Focus

Focus SHALL show a moving aurora behind its panels: folded curtains of light with vertical rays, brightest at their lower edge and fading upwards, over a night sky with faint stars. The lower edge SHALL have the hue of the session goal's colour and the light SHALL turn into a neighbouring hue higher up. A session without a goal SHALL use lime. The aurora SHALL be decorative: hidden from assistive technology and not in the way of any control.

#### Scenario: Goal colour

- **WHEN** the learner opens Focus for a session whose goal is sea blue
- **THEN** the curtains are blue at their lower edge and turn towards violet above it

### Requirement: Focus is dark

Focus SHALL use the dark theme whatever theme the learner chose. Opening and closing Focus SHALL NOT change the learner's choice. Text in Focus SHALL keep a contrast of at least 4.5:1 over the brightest part of the aurora.

#### Scenario: Light theme

- **WHEN** a learner who chose the light theme opens Focus and closes it again
- **THEN** Focus is dark, and the Education Plan is light again, also after a reload

### Requirement: Aurora holds still

The aurora SHALL hold still and dim while a started timer is paused, and SHALL hold still under reduced motion and draw nothing in a hidden tab. Where the browser cannot draw it, a still night sky with a glow in the goal's colour SHALL show instead. When the device draws it too slowly, llmon SHALL lower the resolution of the aurora.

#### Scenario: Timer paused

- **WHEN** the learner pauses the running timer
- **THEN** the aurora dims and stops, and goes on when the timer resumes

#### Scenario: Reduced motion

- **WHEN** the learner's system asks for reduced motion
- **THEN** the aurora is shown as a still picture

#### Scenario: No WebGL

- **WHEN** the browser cannot draw the aurora
- **THEN** Focus shows the still night sky, and everything else works
