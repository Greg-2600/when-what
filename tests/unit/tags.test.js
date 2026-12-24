const test = require("node:test");
const assert = require("node:assert/strict");
const core = require("../../timeline-core.js");

test("every milestone carries at least one curriculum tag", () => {
  core.MILESTONES.forEach((m) => {
    const tags = core.curriculumTagsFor(m);
    assert.ok(tags.length >= 1, `no tags for ${m.title}`);
  });
});

test("all used tags are from the approved taxonomy", () => {
  core.MILESTONES.forEach((m) => {
    core.curriculumTagsFor(m).forEach((t) => {
      assert.ok(core.CURRICULUM_TAGS.includes(t), `unknown tag ${t} on ${m.title}`);
    });
  });
});

test("tags are de-duplicated and ordered consistently", () => {
  core.MILESTONES.forEach((m) => {
    const tags = core.curriculumTagsFor(m);
    assert.equal(new Set(tags).size, tags.length, `dupes on ${m.title}`);
  });
});

test("each taxonomy tag actually teaches something on the line", () => {
  const used = new Set();
  core.MILESTONES.forEach((m) => core.curriculumTagsFor(m).forEach((t) => used.add(t)));
  core.CURRICULUM_TAGS.forEach((t) => assert.ok(used.has(t), `taxonomy tag never used: ${t}`));
});

test("science and humanities coverage is real, not token", () => {
  const eventsWithScience = core.MILESTONES.filter((m) => {
    return core.curriculumTagsFor(m).some((t) =>
      t.includes("astronomy") || t.includes("physics") || t.includes("biology") || t.includes("geology")
    );
  }).length;
  const eventsWithHumanities = core.MILESTONES.filter((m) => {
    return core.curriculumTagsFor(m).some((t) =>
      t.includes("history") || t.includes("religion") || t.includes("empires") || t.includes("art")
    );
  }).length;
  assert.ok(eventsWithScience >= 20, `science coverage thin: ${eventsWithScience}`);
  assert.ok(eventsWithHumanities >= 25, `humanities coverage thin: ${eventsWithHumanities}`);
});

/* -------------------------------------------------------------
   Edge cases beyond the shipped milestone data
   ------------------------------------------------------------- */

test("a milestone with an unknown era and unknown title gets no tags", () => {
  assert.deepEqual(core.curriculumTagsFor({ title: "Unregistered Event", era: "Not An Era" }), []);
});

test("a milestone with no curriculum metadata gets no tags", () => {
  assert.deepEqual(core.curriculumTagsFor({}), []);
  assert.deepEqual(core.curriculumTagsFor({ title: null, era: null }), []);
});

test("era and title lookups are case-sensitive", () => {
  // Wrongly-cased era and title match nothing...
  assert.deepEqual(core.curriculumTagsFor({ title: "the big bang", era: "cosmic origins" }), []);
  // ...while the correctly-cased era still resolves its default tags.
  assert.deepEqual(core.curriculumTagsFor({ title: "the big bang", era: "Cosmic origins" }), [
    "astronomy & space",
    "physics & chemistry",
  ]);
});

test("a known era with an unknown title keeps only the era defaults", () => {
  assert.deepEqual(core.curriculumTagsFor({ title: "Not A Milestone", era: "World Powers" }), [
    "empires & power",
    "ancient history",
  ]);
});

test("a known title with an unknown era keeps only the override tags", () => {
  assert.deepEqual(core.curriculumTagsFor({ title: "The Big Bang", era: "Nowhere" }), [
    "astronomy & space",
    "physics & chemistry",
  ]);
});

test("override tags are appended after era tags without duplication", () => {
  assert.deepEqual(core.curriculumTagsFor({ title: "Photosynthesis Invented", era: "Life" }), [
    "biology & evolution",
    "physics & chemistry",
  ]);
  // Era order wins: the override lists geology first, but biology is the era default.
  assert.deepEqual(core.curriculumTagsFor({ title: "Snowball Earth", era: "Life" }), [
    "biology & evolution",
    "geology & climate",
  ]);
});

test("the taxonomy list holds each tag once, in canonical lowercase", () => {
  assert.equal(new Set(core.CURRICULUM_TAGS).size, core.CURRICULUM_TAGS.length);
  core.CURRICULUM_TAGS.forEach((t) => assert.equal(t, t.toLowerCase()));
});

test("each call returns a fresh array that is safe to mutate", () => {
  const tags = core.curriculumTagsFor(core.MILESTONES[0]);
  const expected = tags.slice();
  tags.push("sneaky extra");
  assert.notEqual(core.curriculumTagsFor(core.MILESTONES[0]), tags);
  assert.deepEqual(core.curriculumTagsFor(core.MILESTONES[0]), expected);
});
