const test = require("node:test");
const assert = require("node:assert/strict");
const core = require("../../timeline-core.js");

test("visibleInCivilization includes the exact age limit but excludes blocked eras", () => {
  assert.equal(core.visibleInCivilization({ yearsAgo: core.HUMAN_MAX, era: "Civilization" }), true);
  assert.equal(core.visibleInCivilization({ yearsAgo: core.HUMAN_MAX + 1, era: "Civilization" }), false);
  assert.equal(core.visibleInCivilization({ yearsAgo: 0, era: "Biblical" }), false);
  assert.equal(core.visibleInCivilization({ yearsAgo: 0, era: "World Powers" }), false);
});

test("assignTiers treats a gap-sized touch as a clash and preserves input order", () => {
  const items = [{ x: 19, w: 10 }, { x: 0, w: 10 }, { x: 18, w: 10 }];
  const original = items.map((item) => ({ ...item }));

  assert.deepEqual(core.assignTiers(items, 8), [0, 0, 1]);
  assert.deepEqual(items, original, "layout assignment does not mutate its inputs");
});

test("assignTiers allows separation just beyond the requested gap", () => {
  assert.deepEqual(core.assignTiers([{ x: 0, w: 10 }, { x: 19, w: 10 }], 8), [0, 0]);
});

test("pickRandomMilestone maps an exact middle bucket deterministically", () => {
  const list = ["first", "middle", "last"];
  assert.equal(core.pickRandomMilestone(list, () => 0.5), "middle");
});
