# learning-materials Specification

## Purpose

Lets a learner work through one session in a focused screen and keep what they produce there as materials: notes with a label and tags, linked to the session and assigned to skills and roles, found again in the Materials view.

## Requirements

### Requirement: Material records

A material SHALL belong to one learner and have a kind, a label of 1 to 120 characters, its content (for a note, a text of at most 10,000 characters and up to 20 pages), up to 10 tags, the session it was made in or none, and the skills and roles it is assigned to. A learner SHALL be able to keep up to 2,000 materials. In this version the only kind SHALL be a note.

#### Scenario: Save a note

- **WHEN** the learner saves a note labelled "Expect/actual recap" with two tags
- **THEN** the note is stored for that learner only and shows with its label and tags

#### Scenario: Limit reached

- **WHEN** a learner with 2,000 materials adds another
- **THEN** llmon refuses it and says the limit is reached

### Requirement: Tags

A tag SHALL be a word or short phrase of 1 to 30 characters. Tags SHALL be compared without case, surrounding spaces or accents, so "Exam" and "exam " are one tag, and a material SHALL NOT carry the same tag twice. While the learner types a tag, llmon SHALL suggest the learner's existing tags that match.

#### Scenario: Reused tag

- **WHEN** the learner has tagged a note "Exam" and types "ex" on another note
- **THEN** llmon suggests "Exam", and choosing it gives both notes the same tag

#### Scenario: Duplicate tag

- **WHEN** the learner adds the tags "idea" and "Idea" to one note
- **THEN** the note keeps one tag "idea"

### Requirement: Focus screen

Each open session of the current week SHALL offer Focus. Focus SHALL open a full-screen layer over the workspace at its own address, so a reload returns to it. The layer SHALL show the session's goal, title, steps as a checklist, result and done-when check, and an optional timer that counts down the session's duration and can be paused. The layer SHALL close only through its close button, Esc or finishing, as dialogs do. Ticked steps and the timer SHALL be kept only in the browser tab.

#### Scenario: Open Focus

- **WHEN** the learner chooses Focus on the session "Write the expect/actual camera contract"
- **THEN** a full-screen layer shows that session's steps as a checklist, its result and its done-when check

#### Scenario: Reload keeps Focus

- **WHEN** the learner reloads the page while in Focus
- **THEN** the same session opens in Focus again with the ticked steps kept

#### Scenario: Not available

- **WHEN** the learner opens the Focus address of a completed session, of another week's session or of another learner's session
- **THEN** llmon does not open Focus and returns to the Education Plan with a notice

### Requirement: Notes in Focus

In Focus the learner SHALL be able to create notes, and change or delete the notes of that session. A note made in Focus SHALL be linked to the session and saved as soon as it is created, so closing Focus loses nothing. Deleting a note SHALL ask for confirmation.

#### Scenario: Note saved while working

- **WHEN** the learner writes a note in Focus and then closes Focus without finishing
- **THEN** the note is kept, linked to the session, and shows again the next time the session opens in Focus

#### Scenario: Delete a note

- **WHEN** the learner deletes a note in Focus and confirms
- **THEN** the note is removed and no longer shows in Focus or in Materials

### Requirement: Finishing a focus

Finishing SHALL show the session's materials and let the learner assign them, together or one by one, to any of their skills and roles. The session's own skill SHALL be preselected. The learner SHALL be able to mark the session complete in the same step. Finishing without changes SHALL keep the materials as they are.

#### Scenario: Assign at the end

- **WHEN** the learner finishes a focus with three notes and adds the role "Platform Engineer" to all of them
- **THEN** each note is assigned to the session's skill and to "Platform Engineer"

#### Scenario: Complete while finishing

- **WHEN** the learner finishes and ticks "Session complete"
- **THEN** the session shows as Done in the week, the same as when it is completed in the session dialog

### Requirement: Materials view

The Materials view SHALL list the learner's materials, newest first, with label, a short excerpt, tags, the assigned skills and roles, the session they were made in and the number of pages. It SHALL filter by skill, by role and by tag; filters combine, so only materials matching all chosen filters show. A filter SHALL be kept in the address.

#### Scenario: Filter by skill

- **WHEN** the learner chooses the skill "Kotlin Multiplatform" in Materials
- **THEN** only materials assigned to Kotlin Multiplatform are listed, and the address carries the filter

#### Scenario: Combined filters

- **WHEN** the learner chooses the skill "Kotlin Multiplatform" and the tag "exam"
- **THEN** only materials assigned to that skill and tagged "exam" are listed

### Requirement: Managing materials

In the Materials view the learner SHALL be able to add a note without a session, open any material, change its label, content, tags, skills and roles, and delete it after confirming. An empty view SHALL say how materials are made and offer to add a note.

#### Scenario: Edit a material

- **WHEN** the learner opens a note in Materials, adds the tag "exam" and removes the skill "Terraform"
- **THEN** the note shows the tag and no longer appears under the Terraform filter

#### Scenario: Empty

- **WHEN** a learner without materials opens Materials
- **THEN** the view explains that notes come from Focus or can be added here, and offers "Add note"

### Requirement: Links survive deletions

Deleting a session, skill or role SHALL keep its materials and remove only the link to it. Deleting the learner's account SHALL remove all their materials.

#### Scenario: Skill deleted

- **WHEN** the learner deletes the skill "Terraform" that two notes are assigned to
- **THEN** both notes remain and are no longer assigned to Terraform

#### Scenario: Account deleted

- **WHEN** the learner deletes their account
- **THEN** none of their materials remain

### Requirement: Materials stay with the learner

Materials, including their pages, SHALL NOT be sent to the language model or the assistant. Another learner's material SHALL read as not found.

#### Scenario: Another learner's material

- **WHEN** a learner requests a material that belongs to someone else
- **THEN** llmon answers that it does not exist

### Requirement: Pages of a note

The learner SHALL be able to add pages to a note from photos (JPEG, PNG, WebP) and PDF files, in the Materials view and in Focus, and remove them. Each PDF page SHALL become one page. Pages SHALL keep the order they were added in. A learner SHALL be able to keep up to 250 MB of pages. Pages SHALL be deleted with their note and with the account.

#### Scenario: Photo of a paper note

- **WHEN** the learner adds a photo to a new note and saves
- **THEN** the note is listed with one page, and opening it shows the photo upright

#### Scenario: PDF with several pages

- **WHEN** the learner adds a PDF of three pages
- **THEN** the note has three pages in the PDF's order

#### Scenario: Page added in Focus

- **WHEN** the learner adds a photo to a note in Focus and then closes Focus
- **THEN** the page is kept with that note in Materials

#### Scenario: Note deleted

- **WHEN** the learner deletes a note with pages
- **THEN** its pages are deleted too

### Requirement: Pages are prepared in the browser

llmon SHALL turn every page into a JPEG picture in the browser before upload, without the photo's metadata, and SHALL NOT upload the original file. A file that is unsupported, unreadable or has more pages than the note can take SHALL be refused as a whole with the reason. A page that could not be stored SHALL stay in the dialog so the learner can try again.

#### Scenario: Place of a photo

- **WHEN** a photo records where it was taken
- **THEN** the stored page does not contain it

#### Scenario: Too many pages

- **WHEN** the learner adds a PDF of 30 pages
- **THEN** llmon adds none of them and says that a note takes at most 20 pages

### Requirement: Viewing pages

A note SHALL show its pages as small pictures. Opening one SHALL show it large, with the previous and next page within reach.

#### Scenario: Read a page

- **WHEN** the learner opens the second of three pages
- **THEN** it is shown large, and they can go to the first or third
