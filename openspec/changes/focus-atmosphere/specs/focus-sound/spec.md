# Spec Delta

## Purpose

Sound in Focus: chimes for the timer and a steady ambient sound that helps to concentrate.

## ADDED Requirements

### Requirement: Timer chimes

Starting or resuming the timer SHALL play a short chime, and the timer reaching zero SHALL play another one, also while the quiz or the finish step is shown.

#### Scenario: Time is up during a quiz

- **WHEN** the timer reaches zero while the learner answers cards in Focus
- **THEN** the closing chime plays and the ambient sound fades out

### Requirement: Ambient sound

Focus SHALL offer the ambient sounds waterfall, birds, waves, rain, calm tones, campfire, monsoon forest (rain with the animals of the forest), summer night, aurora, calm lake and mountains (with the calls of eagles and hawks). The chosen one SHALL fade in when the timer starts or resumes and fade out when it is paused, reset or finished. It SHALL loop without a gap, go on in a hidden tab and end when Focus is closed. The sounds SHALL come from llmon itself without a request to another service.

#### Scenario: Start and pause

- **WHEN** the learner starts the timer and later pauses it
- **THEN** the ambient sound fades in with the start and out with the pause

### Requirement: Calm single sounds

Single sounds inside an ambient sound, such as animal calls, thunder and crackling wood, SHALL stay in the background and SHALL NOT startle: no ambient sound SHALL exceed the common peak.

#### Scenario: A hawk calls

- **WHEN** the mountains play and a hawk calls
- **THEN** the call is heard within the wind, at no more than the common peak

### Requirement: Sound controls

Focus SHALL offer play/pause, next and mute, with the name of the current sound, at all times including the quiz. Play SHALL work without the timer. Next SHALL play the following sound. Mute SHALL silence the chimes too. The chosen sound and mute SHALL be remembered in the browser.

#### Scenario: Muted

- **WHEN** the learner mutes the sound and starts a timer in a later session
- **THEN** neither the chime nor the ambient sound is heard until they unmute or press play

#### Scenario: Next

- **WHEN** the waterfall plays and the learner presses next
- **THEN** it blends into the birds, and the next focus starts with the birds

#### Scenario: Last sound

- **WHEN** the last sound plays and the learner presses next
- **THEN** the first one follows
