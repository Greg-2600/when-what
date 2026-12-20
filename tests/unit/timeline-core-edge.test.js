const test = require("node:test");
const assert = require("node:assert/strict");
const core = require("../../timeline-core.js");

test("searchMilestones treats empty and non-text queries as empty searches", () => {
  ["", "   ", null, 0, false].forEach((query) => {
    assert.deepEqual(core.searchMilestones(query), [], `query ${String(query)} should be empty`);
  });
});

test("fracFor honors custom view boundaries and invalid ages", () => {
  assert.equal(core.fracFor(0, 12_000), 1);
  assert.equal(core.fracFor(12_000, 12_000), 0);
  assert.equal(core.fracFor(12_001, 12_000), null);
  assert.ok(Number.isNaN(core.fracFor(Number.NaN)));
  assert.equal(core.fracFor(Infinity), null);
});

test("time labels switch units at exact magnitude boundaries", () => {
  assert.ok(core.formatTime(999_999).includes("thousand years ago"));
  assert.ok(core.formatTime(1_000_000).includes("million years ago"));
  assert.ok(core.formatTime(999_999_999).includes("million years ago"));
  assert.ok(core.formatTime(1_000_000_000).includes("billion years ago"));

  assert.ok(core.formatShort(999_999).endsWith("kya"));
  assert.equal(core.formatShort(1_000_000), "1 Mya");
  assert.ok(core.formatShort(999_999_999).endsWith("Mya"));
  assert.equal(core.formatShort(1_000_000_000), "1 Bya");
});
