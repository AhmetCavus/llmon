# Spec Delta

## ADDED Requirements

### Requirement: Calm lake

The lake SHALL show still water with soft ripples between mountains in the evening or morning, with an unmoved camera and no people or boats. Its sound SHALL be small waves at the shore, without birds or other animals.

#### Scenario: Calm lake

- **WHEN** the learner switches to the lake in Focus
- **THEN** ripples move over the water and only water and light air are heard

### Requirement: Steppe

The steppe SHALL show a ride down from a high mountain in bright October sun, not in the evening, as seen from a horse, moving only forward, with a monumental panorama of plains and mountain ranges. Far away in the valley SHALL stand the felt tents of a Turkic nomad camp of the 11th century, the time of the Seljuks Tughril and Chaghri Beg. The film SHALL run for at least fifteen seconds before it repeats.

#### Scenario: Riding

- **WHEN** the learner watches the steppe for some seconds
- **THEN** the view has moved on forward and downhill, hawks have turned in the sky, and where the film starts again it goes on without moving back

### Requirement: Hawks over the steppe

Hawks SHALL circle at a distance and turn, climb and beat their wings like real ones; none SHALL slide through the picture.

#### Scenario: Watching a hawk

- **WHEN** the learner follows a hawk over the steppe
- **THEN** it circles, leans into its turns and beats its wings now and then

### Requirement: Sound of the steppe

The sound of the steppe SHALL be a thin mountain wind with calls of hawks now and then; it SHALL NOT swell like waves, and the wind SHALL NOT drown the ride: the steps SHALL be heard softly as the four-beat walk of a horse in the pace of the film, not as the steps of a person, without dull thuds. Now and then the horse itself SHALL be heard, such as a quiet snort, without dominating.

#### Scenario: Listening

- **WHEN** the steppe plays while the learner works
- **THEN** the soft steps of the horse, a light wind, hawks and now and then the horse itself are heard, and nothing like surf

### Requirement: Waterfall

The waterfall SHALL show water falling into a pool in a green forest with an unmoved camera. Its sound SHALL be a natural recording of falling water.

#### Scenario: Falling water

- **WHEN** the learner switches to the waterfall in Focus
- **THEN** the water falls without a visible seam and its sound plays

### Requirement: Looking at the background

Focus SHALL offer a button that hides its panels, so that only the background, the header's controls and the timer show. The same button, Esc and the close button SHALL bring the panels back. What was typed SHALL stay, and the timer SHALL go on. While practising and in the finish step the button SHALL NOT be offered.

#### Scenario: A short break

- **WHEN** the learner hides the panels with a half-typed card and presses Esc a minute later
- **THEN** the panels are back with the half-typed card, the timer has gone on, and Focus is still open

### Requirement: Natural sounds without returning single sounds

The sounds of the campfire, lake, steppe and waterfall SHALL be recordings of at least four minutes without a steady hiss, and llmon SHALL NOT play single sounds over them. Without its recording, the lake and the waterfall SHALL fall back to a computed sound, the lake without an animal call.

#### Scenario: Long session at the campfire

- **WHEN** the learner works beside the campfire for twenty minutes
- **THEN** no crackle comes back in a recognisable pattern

## MODIFIED Requirements

### Requirement: Background themes

Focus and the quiz SHALL offer the backgrounds aurora, eagle mountains, monsoon forest, deep sea, campfire, lake, steppe and waterfall. The aurora SHALL be the default and stay as it is. All others SHALL be films of real places or films that look like real footage, and SHALL loop without a visible seam. Every background SHALL come from llmon itself without a request to another service, and SHALL be hidden from assistive technology.

#### Scenario: First visit

- **WHEN** a learner who never chose a background opens Focus
- **THEN** the aurora shows

### Requirement: Origin of the films

While a film shows that Kling AI generated, a readable note SHALL say so. Real footage SHALL NOT carry this note.

#### Scenario: Note

- **WHEN** the learner switches from the campfire to the lake
- **THEN** the note is visible at the campfire and gone at the lake
