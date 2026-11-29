import assert from "node:assert/strict";
import { test } from "node:test";
import {
  historyOrder,
  isPeriodStart,
  isShownPeriod,
  periodDays,
  periodOf,
  progressBuckets,
  progressQuerySchema,
  progressSummary,
  shiftPeriod,
  timeBySkill,
} from "../src/progress.ts";

const KOTLIN = "a".repeat(24);
const RUST = "b".repeat(24);

const session = (
  date: string,
  start: string,
  minutes: number,
  done: boolean,
  skillId = KOTLIN,
) => ({
  date,
  start,
  minutes,
  done,
  skillId,
});

test("a week runs Monday to Sunday, a month from the 1st to its last day", () => {
  assert.deepEqual(periodOf("week", "2026-11-29"), {
    unit: "week",
    from: "2026-11-23",
    to: "2026-11-29",
  });
  assert.deepEqual(periodOf("month", "2026-11-29"), {
    unit: "month",
    from: "2026-11-01",
    to: "2026-11-30",
  });
  assert.equal(periodOf("month", "2028-02-10").to, "2028-02-29");
  assert.equal(periodDays(periodOf("week", "2026-11-29")).length, 7);
});

test("periods step back and forth across years", () => {
  assert.deepEqual(shiftPeriod("month", "2026-12-01", 1), {
    unit: "month",
    from: "2027-01-01",
    to: "2027-01-31",
  });
  assert.equal(shiftPeriod("month", "2026-12-01", -1).from, "2026-11-01");
  assert.equal(shiftPeriod("month", "2026-01-01", -1).from, "2025-12-01");
  assert.equal(shiftPeriod("week", "2026-12-28", 1).from, "2027-01-04");
  assert.equal(shiftPeriod("week", "2026-11-23", -1).from, "2026-11-16");
});

test("only period starts up to today's period are shown", () => {
  assert.ok(isPeriodStart("week", "2026-11-23"));
  assert.ok(!isPeriodStart("week", "2026-11-24"));
  assert.ok(isPeriodStart("month", "2026-11-01"));
  assert.ok(!isPeriodStart("month", "2026-11-02"));
  assert.ok(!isPeriodStart("month", "2026-02-30"));
  assert.ok(isShownPeriod("week", "2026-11-23", "2026-11-29"));
  assert.ok(isShownPeriod("month", "2025-01-01", "2026-11-29"));
  assert.ok(!isShownPeriod("week", "2026-11-30", "2026-11-29"));
  assert.ok(!isShownPeriod("month", "2026-12-01", "2026-11-29"));
  assert.ok(
    !progressQuerySchema.safeParse({ unit: "year", from: "2026-01-01", today: "2026-11-29" })
      .success,
  );
});

test("the figures count completed of all minutes and sessions, and goals practised", () => {
  const week = [
    session("2026-11-23", "10:00", 45, true),
    session("2026-11-24", "10:00", 90, false, RUST),
    session("2026-11-25", "10:00", 45, false),
  ];
  assert.deepEqual(progressSummary(week), {
    completedMinutes: 45,
    plannedMinutes: 180,
    completed: 1,
    total: 3,
    skillsPractised: 1,
  });
  assert.deepEqual(progressSummary([]), {
    completedMinutes: 0,
    plannedMinutes: 0,
    completed: 0,
    total: 0,
    skillsPractised: 0,
  });
});

test("a week charts each day's completed and planned minutes", () => {
  const buckets = progressBuckets(periodOf("week", "2026-11-23"), [
    session("2026-11-24", "10:00", 60, true),
    session("2026-11-26", "10:00", 30, false),
  ]);
  assert.equal(buckets.length, 7);
  assert.deepEqual(
    buckets.map(({ completed, planned }) => [completed, planned]),
    [
      [0, 0],
      [60, 60],
      [0, 0],
      [0, 30],
      [0, 0],
      [0, 0],
      [0, 0],
    ],
  );
  assert.deepEqual([buckets[1]!.from, buckets[1]!.to], ["2026-11-24", "2026-11-24"]);
});

test("a month charts its weeks, cut to the month's days", () => {
  const buckets = progressBuckets(periodOf("month", "2026-11-10"), [
    session("2026-11-01", "10:00", 30, true),
    session("2026-11-30", "10:00", 60, false),
    session("2026-11-11", "10:00", 45, true),
  ]);
  assert.deepEqual(
    buckets.map(({ from, to }) => [from, to]),
    [
      ["2026-11-01", "2026-11-01"],
      ["2026-11-02", "2026-11-08"],
      ["2026-11-09", "2026-11-15"],
      ["2026-11-16", "2026-11-22"],
      ["2026-11-23", "2026-11-29"],
      ["2026-11-30", "2026-11-30"],
    ],
  );
  assert.deepEqual(
    buckets.map(({ completed, planned }) => [completed, planned]),
    [
      [30, 30],
      [0, 0],
      [45, 45],
      [0, 0],
      [0, 0],
      [0, 60],
    ],
  );
});

test("time by skill ranks goals by completed minutes with their share", () => {
  const ranked = timeBySkill([
    session("2026-11-23", "10:00", 30, true, RUST),
    session("2026-11-24", "10:00", 90, true),
    session("2026-11-25", "10:00", 60, false, RUST),
  ]);
  assert.deepEqual(ranked, [
    { skillId: KOTLIN, minutes: 90, share: 0.75 },
    { skillId: RUST, minutes: 30, share: 0.25 },
  ]);
  assert.deepEqual(timeBySkill([session("2026-11-23", "10:00", 30, false)]), [
    { skillId: KOTLIN, minutes: 0, share: 0 },
  ]);
});

test("the history lists completed sessions first, then by date and time", () => {
  const ordered = historyOrder([
    session("2026-11-23", "18:00", 30, false),
    session("2026-11-25", "10:00", 30, true),
    session("2026-11-23", "09:00", 30, false),
    session("2026-11-24", "10:00", 30, true),
  ]);
  assert.deepEqual(
    ordered.map(({ date, start }) => `${date} ${start}`),
    ["2026-11-24 10:00", "2026-11-25 10:00", "2026-11-23 09:00", "2026-11-23 18:00"],
  );
});
