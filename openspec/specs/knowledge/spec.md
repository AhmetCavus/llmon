# knowledge Specification

## Purpose

Lets a learner keep the technologies, architectures, patterns, practices and guidelines they know or want to know, linked to the skills and roles they belong to, apart from the skills themselves.

## Requirements

### Requirement: Knowledge items

A knowledge item SHALL have a name of up to 60 characters, one type (Technology, Architecture, Pattern, Practice or Guideline), a state (To learn, Learning or Applied; To learn by default) and an optional note of up to 200 characters. It SHALL NOT have a level, a target or a plan. A learner SHALL be able to add, edit and delete items without a model, and keep up to 300.

#### Scenario: Add an item

- **WHEN** the learner adds "MVVM" with the type Architecture and nothing else
- **THEN** the item is saved as To learn, without links

#### Scenario: Limit reached

- **WHEN** a learner with 300 items adds another
- **THEN** llmon refuses it and says that the limit is reached

### Requirement: Unique item names

Item names SHALL be unique per learner across all types, compared without case, spacing or accents.

#### Scenario: Duplicate name

- **WHEN** the learner adds "jetpack compose" while the item "Jetpack Compose" exists
- **THEN** llmon refuses the duplicate and offers to open the existing item

#### Scenario: Same name as a skill

- **WHEN** the learner types a name that one of their skills has as name or alias
- **THEN** the dialog says that this skill exists and still lets the learner save the item

### Requirement: Explaining skill and knowledge

The knowledge dialog and the empty Knowledge page SHALL state the difference in one sentence: a skill is something the learner can do and improve with a level and a plan; knowledge is something they know and apply while doing it.

#### Scenario: First item

- **WHEN** a learner without items opens the Knowledge page
- **THEN** the page states the difference, with an example of each

### Requirement: Links to skills and roles

An item SHALL link to any number of the learner's own skills and roles, including none. Linking SHALL be possible from the item, from the skill dialog and from the role dialog, and all three SHALL show the same links.

#### Scenario: One item in two skills

- **WHEN** "YAGNI" is linked to "Android Development" and "Backend Development"
- **THEN** both skills show it, and changing its state to Applied shows in both

#### Scenario: New item from the skill dialog

- **WHEN** the learner types "Koin" in a skill's knowledge field, chooses Technology and saves the skill
- **THEN** the item "Koin" exists and is linked to that skill

#### Scenario: Cancelled dialog

- **WHEN** the learner changes a skill's knowledge and closes the dialog without saving
- **THEN** no item and no link has changed

#### Scenario: Another account's record

- **WHEN** a request links an item to a skill or role of another account
- **THEN** it is answered as not found and nothing is changed

### Requirement: Knowledge of a role

A role SHALL show the items linked to it directly and the items of the skills its requirements link to, each item once. Items that come through a skill SHALL name that skill and SHALL be changed there, not in the role.

#### Scenario: Through a skill

- **WHEN** "Android Developer" links the skill "Android Development", which has "MVVM" and "Koin"
- **THEN** the role shows both items, each with "Android Development" as where it comes from

#### Scenario: Both ways

- **WHEN** "Kotlin Coding Guidelines" is linked to a role and to one of its skills
- **THEN** the role shows it once, as linked directly

### Requirement: Knowledge does not change coverage

Knowledge SHALL NOT change a role's coverage, whether a target role is ready, a skill's level or status, or the comparison with a project brief.

#### Scenario: Open knowledge on a ready role

- **WHEN** every must-have of a target role is met and three of its items are To learn
- **THEN** the role still shows "Ready"

### Requirement: Knowledge page

The Knowledge page SHALL list the learner's items grouped by type, hiding empty groups, each with its name, state and links. Filters by type, state, skill and role SHALL combine and be kept in the address. The learner SHALL be able to change an item's state in the list. Filtering by role SHALL include the items of that role's linked skills.

#### Scenario: Combined filters

- **WHEN** the learner filters by the skill "Android Development" and the state To learn
- **THEN** only To learn items of that skill are listed, and reloading the page keeps the filters

#### Scenario: Change a state in the list

- **WHEN** the learner sets "Hilt" to Applied in the list
- **THEN** it is saved and shown as Applied without opening the dialog

### Requirement: Links survive deletions

Deleting a skill or a role SHALL only unlink its knowledge items. Deleting an item SHALL remove it from every skill and role and change nothing else. Items SHALL be deleted with the learner's account or when they leave llmon.

#### Scenario: Skill deleted

- **WHEN** the learner deletes the skill "Android Development", the only link of "Koin"
- **THEN** "Koin" stays on the Knowledge page without a link

### Requirement: Suggested knowledge

For a skill, a learner SHALL be able to ask llmon for up to 12 knowledge items with a name and a type. Suggestions SHALL leave out items already linked to the skill and names of the learner's skills. A suggestion that names an existing item SHALL be offered as a link to it. Nothing SHALL be added until the learner accepts a suggestion and saves the skill.

#### Scenario: Accept some suggestions

- **WHEN** llmon suggests "MVVM", "Koin" and "Hilt" and the learner accepts the first two and saves
- **THEN** those two are linked to the skill, new ones as To learn, and "Hilt" is not stored

#### Scenario: Suggestion that exists

- **WHEN** llmon suggests "YAGNI" for a skill and the learner already has "YAGNI" on another skill
- **THEN** accepting it links the existing item and keeps its type, state and note

### Requirement: Suggestions run in the background

Suggesting knowledge SHALL run as a cancellable background model task with a per-account hourly limit. The request SHALL carry only the skill's name, aliases, levels and the names of its linked items, marked as data. Unusable answers SHALL be dropped. Without a model the action SHALL be unavailable with an explanation.

#### Scenario: No model

- **WHEN** no model is available and the learner opens a skill
- **THEN** the suggest action is disabled with an explanation, and items can still be added by hand

#### Scenario: Unknown type in the answer

- **WHEN** the model's answer gives an item a type that does not exist
- **THEN** that item is not shown

### Requirement: Move a skill to knowledge

A learner SHALL be able to turn a skill into a knowledge item. They choose its type and the skills it belongs to. The item SHALL keep the name, take the outcome as its note, be Applied for an Established skill, Learning for a Learning one and otherwise To learn, and be linked to the roles that required the skill. The skill SHALL then be removed. llmon SHALL NOT propose or do this on its own.

#### Scenario: Move Jetpack Compose

- **WHEN** the learner moves the Established skill "Jetpack Compose" as a Technology of "Android Development"
- **THEN** it is an Applied item linked to that skill, and no longer a skill

#### Scenario: Item exists already

- **WHEN** an item with the skill's name exists
- **THEN** the confirmation says so, the existing item keeps its type, state and note and gains the new links, and the skill is removed

### Requirement: Moving a skill loses nothing unseen

llmon SHALL refuse to move a skill that has sessions in any week, kept resources or documentation, and SHALL name what stands in the way. Otherwise the confirmation SHALL name what is dropped (levels, milestones, strategic goal, evidence, aliases) and each role whose requirement becomes unlinked and counts as open.

#### Scenario: Skill with sessions

- **WHEN** the learner moves a skill that has a completed session
- **THEN** llmon refuses, says that its learning time would be lost, and changes nothing

#### Scenario: Skill required by a role

- **WHEN** the skill is a met must-have of "Android Developer"
- **THEN** the confirmation says that this requirement will count as open there

### Requirement: Make an item a skill

A learner SHALL be able to turn an item into a Learning skill with the item's name, its note as outcome, an unassessed level and the default target. The item and its links SHALL then be removed, after a confirmation that names them. If a skill already has that name or alias, llmon SHALL refuse and offer to open it.

#### Scenario: Koin becomes a skill

- **WHEN** the learner makes the item "Koin" a skill and confirms
- **THEN** "Koin" is listed as a Learning skill and is no longer on the Knowledge page
