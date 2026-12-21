const test = require("node:test");
const assert = require("node:assert/strict");
const core = require("../../timeline-core.js");

test("formatTime uses the thousand-year unit at its lower boundary", () => {
  assert.equal(core.formatTime(1_000), "1 thousand years ago");
});
