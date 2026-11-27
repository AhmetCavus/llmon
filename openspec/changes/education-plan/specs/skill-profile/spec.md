# Spec Delta

## MODIFIED Requirements

### Requirement: Dashboard summary

The Dashboard SHALL show the number of skills that need review with an action to the next one, the learner's project briefs with their review progress, and an action to add a project brief. It SHALL also show the time planned this week, the next open session ("Up next") with a link to it, and this week's sessions with their state (Complete, Today, Scheduled) and a link to the full plan. The empty state SHALL remain until the learner has a skill, an experience entry or a brief.

#### Scenario: Briefs on the Dashboard

- **WHEN** a learner has a brief with five requirements of which two are decided
- **THEN** the Dashboard lists the brief with "2 of 5 reviewed" and a link to its review

#### Scenario: Next session on the Dashboard

- **WHEN** a learner has an open session today at 18:00 and another on Saturday
- **THEN** the Dashboard shows today's session under "Up next" as "Today · 18:00" with its goal and duration, and lists both under this week's learning
