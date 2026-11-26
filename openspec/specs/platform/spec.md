# Project source and platform

## Purpose

Provide the llmon application as open source on the Yappio foundation, with source access visible to visitors and learners.

## Requirements

### Requirement: Project source access

llmon SHALL expose the configured public project GitHub link in the landing header, landing footer and workspace footer. The link SHALL be labelled GitHub, open the project repository in a new tab and provide an accessible name. Until the repository URL is confirmed, the preview SHALL explain that the link is forthcoming.

#### Scenario: Open the project source

- **GIVEN** A public llmon repository URL is configured.
- **WHEN** A visitor or learner activates GitHub.
- **THEN** The repository opens in a new tab without changing the current workspace.

#### Scenario: Await the repository URL

- **GIVEN** No public repository URL is configured.
- **WHEN** A visitor or learner activates GitHub.
- **THEN** The preview explains that the project repository link is forthcoming.

### Requirement: Open-source application

llmon SHALL publish its application source, its selected open-source licence and contributor setup instructions. The selected licence SHALL be recorded before publication. Setup SHALL describe dependency access and configuration.

#### Scenario: Prepare a local installation

- **GIVEN** A contributor opens the public project repository.
- **WHEN** They follow the setup instructions.
- **THEN** The instructions identify all required packages and any access prerequisites.

### Requirement: Yappio foundation

llmon SHALL use Yappio's application foundation for accounts, sessions and domain storage, following the ellma and assma integration pattern.

#### Scenario: Start a development instance

- **GIVEN** Yappio packages and the documented configuration are available.
- **WHEN** A contributor starts llmon.
- **THEN** llmon uses Yappio for its platform services and keeps its learning domain records scoped to the learner's account.
