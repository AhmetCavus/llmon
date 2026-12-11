# Spec Delta

## MODIFIED Requirements

### Requirement: Project briefs
A learner SHALL be able to add a project brief with a title, an optional link and a description, from the Dashboard or the Projects page, and later edit or delete it. The interface SHALL call a project brief a "project" in tabs, headings and actions. A brief's review SHALL open at its own address under the Profile view. The link SHALL be kept as a reference only; llmon SHALL NOT fetch it.

#### Scenario: Add a brief
- **WHEN** a learner adds a brief titled "Mobile camera engineer" with its description
- **THEN** the brief is saved and requirement extraction starts for it

#### Scenario: Open a brief's review
- **WHEN** a learner selects the project "Mobile camera engineer" on the Projects page
- **THEN** its review opens at `/profile/projects/<id>`, and its back link returns to the Projects page
