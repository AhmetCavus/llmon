# Skill review

## Purpose

Compare a project requirement with the learner’s experience. Project requirements, profile evidence and learner decisions.

## Requirements

### Requirement: Skill review

llmon SHALL show the source requirement and available profile evidence together. The learner can confirm prior experience, choose a learning goal or skip a suggestion.

#### Scenario: A skill is missing from the CV

- **GIVEN** A project asks for KMP camera integration and the CV mentions native camera work.
- **WHEN** The learner opens the suggested skill gap.
- **THEN** The review displays both pieces of evidence and leaves the decision to the learner.

#### Scenario: The learner has already used the skill

- **GIVEN** The learner can describe relevant prior work.
- **WHEN** They add that evidence and confirm their current level.
- **THEN** The Skills page reflects the update and the suggestion no longer needs review.

### Requirement: Project briefs
A learner SHALL be able to add a project brief with a title, an optional link and a description, from the Dashboard or the Projects page, and later edit or delete it. The interface SHALL call a project brief a "project" in tabs, headings and actions. A brief's review SHALL open at its own address under the Profile view. The link SHALL be kept as a reference only; llmon SHALL NOT fetch it.

#### Scenario: Add a brief
- **WHEN** a learner adds a brief titled "Mobile camera engineer" with its description
- **THEN** the brief is saved and requirement extraction starts for it

#### Scenario: Open a brief's review
- **WHEN** a learner selects the project "Mobile camera engineer" on the Projects page
- **THEN** its review opens at `/profile/projects/<id>`, and its back link returns to the Projects page

### Requirement: Requirement extraction
llmon SHALL split a brief's description into individually reviewable requirements, each with the original wording, a normalised skill name, whether it is mandatory or optional, and a category (technical skill, methodology, domain, language, certification, other). Compound requirements SHALL be split. The learner SHALL be able to edit, add and remove requirements. Unchanged briefs SHALL NOT be extracted again.

#### Scenario: Compound requirement
- **WHEN** a brief says "Must have Kotlin Multiplatform and Android accessibility experience"
- **THEN** two mandatory requirements are listed, "Kotlin Multiplatform" and "Android accessibility"

#### Scenario: Extraction unavailable
- **WHEN** the model cannot be reached after a brief is added
- **THEN** the brief is saved without requirements and the learner can enter its requirements by hand

### Requirement: Hybrid matching
llmon SHALL rate each requirement against the learner's experience entries and skills as direct, transferable, partial, gap or unknown, with the cited supporting entries and a one-sentence note. A requirement whose skill matches an Established skill by name or alias SHALL be direct without the model. A direct, transferable or partial result without a valid citation SHALL become unknown. A gap SHALL be kept only when it cites related experience that falls short; otherwise it SHALL become unknown.

#### Scenario: Related but not the same
- **WHEN** a requirement asks for KMP camera integration and an experience entry describes native Android camera work
- **THEN** the requirement is rated transferable or partial, citing that entry

#### Scenario: Nothing documented
- **WHEN** no experience entry or skill relates to a requirement
- **THEN** the requirement is rated unknown, not gap, and the review asks whether the learner has this experience

#### Scenario: Citation that does not exist
- **WHEN** the model rates a requirement as direct but cites an entry the learner does not have
- **THEN** llmon shows the requirement as unknown

### Requirement: Review decisions
For each requirement the learner SHALL choose one of: confirm prior experience (current level and evidence), set a learning goal (target level and intended outcome), or skip. Confirming SHALL make the matching skill Established; a learning goal SHALL make it Learning; skipping SHALL leave the skill profile unchanged or mark an existing suggestion Deferred. Each skill SHALL record the requirement and brief it came from.

#### Scenario: Choose a learning goal
- **WHEN** a learner sets the learning goal "Independent" with the outcome "Build a camera demo with a shared Kotlin contract" for a requirement
- **THEN** the skill appears under Learning on the Skills page with that target, outcome and the brief as its source

### Requirement: Decisions survive reassessment
Requirements SHALL have stable identities derived from their normalised wording and category, and learner decisions and corrections SHALL stay attached to them when a brief or the profile changes and matching runs again. llmon SHALL indicate when a brief's matching is older than the latest profile or brief change.

#### Scenario: Reassess after a new experience entry
- **WHEN** a learner adds an experience entry and reassesses a brief with two decided requirements
- **THEN** the two decisions are kept and only the undecided requirements show new results

#### Scenario: Outdated matching
- **WHEN** the learner imports new experience after a brief was matched
- **THEN** the brief review states that the results may be outdated and offers to reassess
