import assert from "node:assert/strict";
import { test } from "node:test";
import {
  currentPath,
  legacyPath,
  PROFILE_PAGES,
  profilePageOf,
  profilePath,
  PROJECT_PATH,
  projectPath,
} from "../src/profilePaths.ts";

const id = "65a1b2c3d4e5f60718293a4b";

test("every Profile page sits at /profile/<page>", () => {
  assert.deepEqual(
    PROFILE_PAGES.map((page) => profilePath(page)),
    [
      "/profile/skills",
      "/profile/roles",
      "/profile/knowledge",
      "/profile/projects",
      "/profile/experience",
    ],
  );
  assert.equal(profilePath("roles", { role: id }), `/profile/roles?role=${id}`);
  assert.equal(projectPath(id, { job: "j1" }), `/profile/projects/${id}?job=j1`);
  assert.equal(PROJECT_PATH.exec(projectPath(id))?.[1], id);
});

test("the page an address belongs to", () => {
  assert.equal(profilePageOf("/profile/experience"), "experience");
  assert.equal(profilePageOf(`/profile/projects/${id}`), "projects");
  assert.equal(profilePageOf("/profile"), null);
  assert.equal(profilePageOf("/profile/other"), null);
});

test("old Skills addresses and a bare /profile lead to their place, query kept", () => {
  assert.equal(legacyPath("/skills"), "/profile/skills");
  assert.equal(legacyPath("/skills", `?skill=${id}`), `/profile/skills?skill=${id}`);
  assert.equal(legacyPath("/skills", "add=skill"), "/profile/skills?add=skill");
  assert.equal(legacyPath(`/skills/briefs/${id}`, "?job=j1"), `/profile/projects/${id}?job=j1`);
  assert.equal(legacyPath("/profile"), "/profile/skills");
  assert.equal(legacyPath("/profile", `?skill=${id}`), `/profile/skills?skill=${id}`);
  assert.equal(currentPath(`/skills/briefs/${id}?job=j1`), `/profile/projects/${id}?job=j1`);
  assert.equal(currentPath("/education"), "/education");
});

test("other addresses need no redirect", () => {
  assert.equal(legacyPath("/profile/skills"), null);
  assert.equal(legacyPath("/education"), null);
  assert.equal(legacyPath("/skills/briefs/not-an-id"), null);
  assert.equal(legacyPath(`/skills/briefs/${id}/extra`), null);
});
