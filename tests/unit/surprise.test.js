const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const core = require("../../timeline-core.js");

test("pickRandomMilestone picks the first element with rng 0", () => {
  const list = ["a", "b", "c"];
  assert.equal(core.pickRandomMilestone(list, () => 0), "a");
});

test("pickRandomMilestone picks the last element with rng near 1", () => {
  const list = ["a", "b", "c"];
  assert.equal(core.pickRandomMilestone(list, () => 0.999999), "c");
  // defensive clamp: rng returning exactly 1 still yields the last element
  assert.equal(core.pickRandomMilestone(list, () => 1), "c");
  // and a negative value still yields the first element
  assert.equal(core.pickRandomMilestone(list, () => -0.5), "a");
});

test("pickRandomMilestone returns elements of the real milestone list", () => {
  for (let k = 0; k < 100; k++) {
    const pick = core.pickRandomMilestone(core.MILESTONES, Math.random);
    assert.ok(core.MILESTONES.includes(pick), "pick is a milestone");
  }
});

test("pickRandomMilestone is deterministic for the same rng sequence", () => {
  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  const a = core.pickRandomMilestone(core.MILESTONES, rng(42));
  const b = core.pickRandomMilestone(core.MILESTONES, rng(42));
  assert.equal(a, b);
  assert.ok(a && typeof a.title === "string", "pick is a milestone object");
});

test("pickRandomMilestone returns null for empty or invalid lists", () => {
  assert.equal(core.pickRandomMilestone([], () => 0.5), null);
  assert.equal(core.pickRandomMilestone(null, () => 0.5), null);
  assert.equal(core.pickRandomMilestone(undefined, () => 0.5), null);
  assert.equal(core.pickRandomMilestone("not-a-list", () => 0.5), null);
  assert.equal(core.pickRandomMilestone({ 0: "a", length: 1 }, () => 0.5), null);
});

test("pickRandomMilestone returns null for a missing or invalid rng", () => {
  assert.equal(core.pickRandomMilestone(["a", "b"]), null);
  assert.equal(core.pickRandomMilestone(["a", "b"], null), null);
  assert.equal(core.pickRandomMilestone(["a", "b"], 42), null);
});

test("the surprise button markup exists in timeline.html", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "..", "timeline.html"), "utf8");
  const btn = html.match(/<button[^>]*id="surprise-btn"[^>]*>/);
  assert.ok(btn, "a button with id=surprise-btn exists");
  assert.match(btn[0], /class="[^"]*\bseg\b/, "button uses the seg class");
  assert.match(btn[0], /title="[^"]+"/, "button has a title");
  assert.match(btn[0], /aria-label="[^"]+"/, "button has an accessible label");
  assert.match(btn[0], /type="button"/, "button is type=button");
});