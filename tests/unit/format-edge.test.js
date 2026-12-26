const test = require("node:test");
const assert = require("node:assert/strict");
const core = require("../../timeline-core.js");

test("formatTime uses the thousand-year unit at its lower boundary", () => {
  assert.equal(core.formatTime(1_000), "1 thousand years ago");
});

test("empty input falls back to the present-day wording", () => {
  assert.equal(core.formatTime(""), "0 years ago");
  assert.equal(core.formatShort(""), "0 ya");
});

test("invalid input never crashes the formatters", () => {
  assert.equal(typeof core.formatTime(NaN), "string");
  assert.equal(typeof core.formatShort(NaN), "string");
  assert.equal(core.formatTime(-5), "-5 years ago");
  assert.equal(core.formatShort(-5), "-5 ya");
});

test("formatTime switches units exactly at the million- and billion-year boundaries", () => {
  assert.ok(core.formatTime(999_999).includes("thousand years ago"));
  assert.equal(core.formatTime(1_000_000), "1 million years ago");
  assert.equal(core.formatTime(1_000_000_000), "1 billion years ago");
  assert.ok(core.formatTime(999_999_999).includes("million years ago"));
});

test("formatShort switches units exactly at the million- and billion-year boundaries", () => {
  assert.equal(core.formatShort(999_999), "1000 kya");
  assert.equal(core.formatShort(1_000_000), "1 Mya");
  assert.equal(core.formatShort(999_999_999), "1000 Mya");
  assert.equal(core.formatShort(1_000_000_000), "1 Bya");
});

test("sub-year ages round to whole years instead of vanishing", () => {
  assert.equal(core.formatTime(0.4), "0 years ago");
  assert.equal(core.formatTime(1.6), "2 years ago");
  assert.equal(core.formatShort(0.4), "0 ya");
  assert.equal(core.formatShort(1.6), "2 ya");
});
