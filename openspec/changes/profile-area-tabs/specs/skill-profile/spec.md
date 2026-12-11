# Spec Delta

## MODIFIED Requirements

### Requirement: Skills page
The Skills page is the first page of the Profile view. It SHALL list the learner's skills with name, source, current level, target level and status, filterable by All skills, Learning, Needs review, Established and, when present, Deferred. When suggestions need review, the page SHALL show how many and lead to the first one. Roles, project briefs and experience SHALL NOT be listed on the Skills page; they have their own Profile pages.

#### Scenario: Filter to review
- **WHEN** a learner selects the Needs review filter
- **THEN** only skills with status Needs review are listed, each with a Review action

#### Scenario: Review line
- **WHEN** three skills need review
- **THEN** the page states "3 skills need your review" and its action opens the first of them

#### Scenario: Roles have their own page
- **WHEN** a learner has the target role "Platform Engineer" with 2 of 4 must-haves met
- **THEN** the Skills page does not list it, and the Roles page lists it under "Aiming for" with "2 of 4 must-haves covered"
