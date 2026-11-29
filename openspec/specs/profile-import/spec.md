# profile-import Specification

## Purpose

Brings the learner's experience into llmon as reviewable experience entries and skills, from pasted CV text, a PDF or Word file, or manual entry, so it can serve as evidence in skill review.

## Requirements

### Requirement: Import sources
A learner SHALL be able to import a profile by pasting CV text or by choosing a PDF or Word (.docx) file. A chosen file SHALL be converted to text in the browser; only the text SHALL be sent to llmon.

#### Scenario: Import a PDF
- **WHEN** a learner chooses a text-based PDF CV
- **THEN** llmon shows the extracted text length and starts reading it without uploading the file

#### Scenario: Unreadable file
- **WHEN** a learner chooses a scanned PDF without a text layer
- **THEN** llmon explains that no text was found and suggests pasting the text instead

### Requirement: Suggested experience and skills
llmon SHALL read the CV text and suggest experience entries (organisation, role, period, description, skills used) and skills with the part of the CV that mentions them. Suggestions SHALL NOT invent periods, organisations or skills that the text does not contain.

#### Scenario: CV with camera work
- **WHEN** a CV describes "native Android camera features for a health app (2022–2024)"
- **THEN** the suggestions contain that entry with its period and skills such as Android and camera APIs, each linked to the CV passage

### Requirement: Review and selection
The learner SHALL review the suggestions, deselect or edit entries and skills, and save only the selection. Skills that already exist in the profile SHALL be marked as already present and SHALL NOT be duplicated.

#### Scenario: Keep only some suggestions
- **WHEN** a learner deselects two of five suggested entries and saves
- **THEN** exactly the three selected entries and their selected skills are added to the profile

#### Scenario: Skill already in the profile
- **WHEN** a suggested skill matches an existing skill by name or alias
- **THEN** the review shows it as already present and saving adds the new evidence to the existing skill instead of a second skill

### Requirement: Imported skills need review
Skills added by an import SHALL start with the status Needs review and level Unassessed, so the learner confirms their level before llmon treats them as established.

#### Scenario: After an import
- **WHEN** a learner saves imported skills
- **THEN** the Skills page lists them under Needs review with the CV as their source

### Requirement: Manual experience
A learner SHALL be able to add, edit and delete experience entries by hand. Deleting an entry SHALL remove it from the evidence of every skill and decision that cited it.

#### Scenario: Delete cited experience
- **WHEN** a learner deletes an experience entry that a confirmed skill cites
- **THEN** the skill keeps its level and status, and the entry no longer appears as its evidence
