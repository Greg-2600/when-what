const test = require("node:test");
const assert = require("node:assert/strict");
const core = require("../../timeline-core.js");

test("searchMilestones returns relevant results for a keyword", () => {
  const r = core.searchMilestones("moon");
  assert.ok(Array.isArray(r) && r.length >= 1, "moon search returns results");
  assert.ok(r.includes(core.MILESTONES.findIndex((m) => m.title === "Moon Landing")), "Moon Landing included");
});

test("searchMilestones handles multi-word queries", () => {
  const r = core.searchMilestones("first life");
  assert.ok(r.length >= 1, "first life returns results");
});

test("searchMilestones returns empty for nonsense", () => {
  const r = core.searchMilestones("zzzzxxxxx");
  assert.equal(r.length, 0);
});

test("searchMilestones is deterministic", () => {
  const a = core.searchMilestones("space");
  const b = core.searchMilestones("space");
  assert.deepEqual(a, b);
});

test("searchMilestones returns no results for empty or whitespace-only queries", () => {
  assert.deepEqual(core.searchMilestones(""), []);
  assert.deepEqual(core.searchMilestones(" \t\n "), []);
});

test("searchMilestones ignores case and extra whitespace", () => {
  assert.deepEqual(core.searchMilestones("  MOON  "), core.searchMilestones("moon"));
  assert.deepEqual(core.searchMilestones(" FIRST   LIFE "), core.searchMilestones("first life"));
});

test("searchMilestones handles edge cases like null, undefined, numeric, and special character queries safely", () => {
  assert.deepEqual(core.searchMilestones(null), []);
  assert.deepEqual(core.searchMilestones(undefined), []);
  assert.deepEqual(core.searchMilestones(), []);
  assert.deepEqual(core.searchMilestones(123), []);
  assert.deepEqual(core.searchMilestones("!@#$%^&*()"), []);
});

test("searchMilestones respects limit parameter", () => {
  const results = core.searchMilestones("space", 2);
  assert.ok(Array.isArray(results) && results.length <= 2, "respects limit <= 2");
});
