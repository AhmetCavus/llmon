# Spec Delta

## ADDED Requirements

### Requirement: Calm lake

The lake SHALL show still water with soft ripples between mountains in the evening or morning, with an unmoved camera and no people or boats. Its sound SHALL be small waves at the shore, without birds or other animals.

#### Scenario: Calm lake

- **WHEN** the learner switches to the lake in Focus
- **THEN** ripples move over the water and only water and light air are heard

### Requirement: Steppe

The steppe SHALL show a slow ride along the ridge of a steppe mountain in bright October sun, not in the evening, as seen from a horse, moving only forward, with a wide panorama of plains and mountain ranges, hawks that fly in the sky, and no other people. The film SHALL run for at least fifteen seconds before it repeats. Its sound SHALL be led by the wind over the grass, with calls of hawks now and then; the hooves SHALL stay faintly in the background.

#### Scenario: Riding

- **WHEN** the learner watches the steppe for some seconds
- **THEN** the view has moved on forward, hawks have moved across the sky, and where the film starts again it goes on without moving back

#### Scenario: Listening

- **WHEN** the steppe plays while the learner works
- **THEN** wind and hawks are heard, and no step stands out

### Requirement: Waterfall

The waterfall SHALL show water falling into a pool in a green forest with an unmoved camera. Its sound SHALL be a natural recording of falling water.

#### Scenario: Falling water

- **WHEN** the learner switches to the waterfall in Focus
- **THEN** the water falls without a visible seam and its sound plays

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
