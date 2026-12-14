## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Material records

A material SHALL belong to one learner and have a kind, a label of 1 to 120 characters, its content (for a note, a text of at most 10,000 characters and up to 20 pages), up to 10 tags, the session it was made in or none, and the skills and roles it is assigned to. A learner SHALL be able to keep up to 2,000 materials. In this version the only kind SHALL be a note.

#### Scenario: Save a note

- **WHEN** the learner saves a note labelled "Expect/actual recap" with two tags
- **THEN** the note is stored for that learner only and shows with its label and tags

#### Scenario: Limit reached

- **WHEN** a learner with 2,000 materials adds another
- **THEN** llmon refuses it and says the limit is reached

### Requirement: Materials view

The Materials view SHALL list the learner's materials, newest first, with label, a short excerpt, tags, the assigned skills and roles, the session they were made in and the number of pages. It SHALL filter by skill, by role and by tag; filters combine, so only materials matching all chosen filters show. A filter SHALL be kept in the address.

#### Scenario: Filter by skill

- **WHEN** the learner chooses the skill "Kotlin Multiplatform" in Materials
- **THEN** only materials assigned to Kotlin Multiplatform are listed, and the address carries the filter

#### Scenario: Combined filters

- **WHEN** the learner chooses the skill "Kotlin Multiplatform" and the tag "exam"
- **THEN** only materials assigned to that skill and tagged "exam" are listed

### Requirement: Materials stay with the learner

Materials, including their pages, SHALL NOT be sent to the language model or the assistant. Another learner's material SHALL read as not found.

#### Scenario: Another learner's material

- **WHEN** a learner requests a material that belongs to someone else
- **THEN** llmon answers that it does not exist
