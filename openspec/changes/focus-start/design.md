# Design

## Context

Focus shows one open session of this week, at `/education/focus/<id>`. Notes and cards made there carry the session's id. Sessions may not overlap, and a week holds at most 40.

## Goals / Non-Goals

**Goals:** two clicks from any page to a running timer; real learning time in Progress; an untouched plan. **Non-Goals:** a sixth view, a history of its own for free focus.

## Decisions

**The dialog starts on the click of a choice.** The goal is preselected: the last one used, else the goal of the next session, else the first. Each choice under it is a button that starts, so no separate start action is needed. An unfinished free focus of the goal comes first, then its open sessions, then the durations.

**A free focus lives at `/focus/<skillId>`** as a layer over the Dashboard. The tab's session storage holds its timer, chosen minutes, time already spent before a reset, and the ids of notes and cards made in it. No session exists before it is finished, so nothing has to be cleaned up when it is left.

**Leaving pauses it.** Otherwise the clock would count time spent elsewhere. Opening it again from the dialog lets the timer go on.

**Finishing sends one request**, `POST /sessions/focus`, with the goal, title, start, minutes and the ids of its notes and cards. The API creates a completed session with source `focus` and links those records; ids that no longer exist or are not the learner's are left out. The day is the learner's today and the start is now minus the time spent, never before midnight. That avoids sessions across two days or in last week.

**Time spent** is what the timer ran, rounded to minutes. Under 5 minutes, the shortest session llmon knows, nothing is recorded and the finish step says so. At most 480 are recorded.

**Source `focus` is outside the plan's rules.** `overlaps` ignores it on either side, so a planned session can still be completed or moved over it. It counts neither toward the 40 sessions of a week nor toward planned time, only toward the learner's total of 2,000. It stays completed: it can be edited and deleted, not reopened. The plan's prompt leaves it out of the completed sessions, so measured prompts stay as they are.

**In the skill dialog** the action reads "Save and focus", because Focus replaces the page and unsaved input would be lost.

**The way back** is the last address before Focus, kept in memory. After a reload it is the Education Plan for a session and the Dashboard for a free focus.

## Risks / Trade-offs

- [Two free focuses in two tabs for one goal] → Each tab keeps its own; both can be recorded.
- [Leaving with the browser's back button does not pause] → The timer still ends at the chosen length, so at most that is counted.
- [A focus finished the next morning counts for that day] → Accepted; day and time can be edited.
