# Spec Delta

## MODIFIED Requirements

### Requirement: Learning cards

A card SHALL have a key of up to 200 characters and a description of up to 1,000 characters, both required, and MAY be linked to one of the learner's skills and one of their experience entries. A learner SHALL be able to add, edit and delete cards, up to 2,000. Cards SHALL be visible to their learner only. They SHALL NOT be part of a conversation with the assistant, and SHALL be sent to a model only on a request for a memory scene. Deleting a session, skill or experience entry SHALL keep its cards without that link.

#### Scenario: Card linked to an experience

- **WHEN** the learner adds the card "Helm chart" with a description and the experience entry "DevOps Engineer · Contoso"
- **THEN** the card is kept with that link and shows the entry's name

#### Scenario: Experience deleted

- **WHEN** the learner deletes that experience entry
- **THEN** the card stays without an experience

#### Scenario: Foreign link

- **WHEN** a request links a card to another learner's skill, session or experience entry
- **THEN** nothing is stored

#### Scenario: Assistant asked about cards

- **WHEN** the learner asks the assistant about their cards
- **THEN** the assistant receives none of their contents
