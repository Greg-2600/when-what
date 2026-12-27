// Offline, deterministic edge-case tests for timeline search (issue #48).
// Covers regex metacharacters (which must never be interpreted as patterns
// or throw), case sensitivity, and resilience when optional milestone
// fields are missing or null.
const test = require("node:test");
const assert = require("node:assert/strict");
const core = require("../../timeline-core.js");

// ---------------------------------------------------------------------------
// Regex metacharacters: queries made only of metacharacters tokenize away
// to nothing, so they must return [] safely instead of throwing or matching
// everything.
// ---------------------------------------------------------------------------

test("searchMilestones returns empty for queries made only of regex metacharacters", () => {
  const metacharQueries = [
    ".", "*", "+", "?", "[", "]", "(", ")", "\\", "^", "$", "|",
    ".*", ".+", ".?", "*+", "??", "[]", "()", "\\\\", "[^]",
    "[a-z]+", "a{2,3}", "x{0,1}", "^$", "a|b",
  ];
  metacharQueries.forEach((q) => {
    let result;
    assert.doesNotThrow(() => { result = core.searchMilestones(q); }, `query ${JSON.stringify(q)} must not throw`);
    assert.deepEqual(result, [], `query ${JSON.stringify(q)} yields no searchable tokens`);
  });
});

test("searchMilestones does not treat metacharacters as wildcards or character classes", () => {
  // If "." or "*" were compiled into a regex, these would match broadly.
  assert.deepEqual(core.searchMilestones("m??n"), [], "?? is not a wildcard for 'moon'");
  assert.deepEqual(core.searchMilestones("[aeiou]+"), [], "character class matches no multi-char tokens");
  assert.deepEqual(core.searchMilestones(".*"), [], ".* does not match the whole corpus");
});

test("searchMilestones strips metacharacters around real words without changing results", () => {
  const baseline = core.searchMilestones("moon");
  assert.ok(baseline.length >= 1, "baseline 'moon' search returns results");
  ["moon.", "moon*", "moon+", "moon?", "[moon]", "(moon)", "moon\\.", "\\.moon", "((moon))", "moon..."].forEach((q) => {
    assert.deepEqual(core.searchMilestones(q), baseline, `query ${JSON.stringify(q)} behaves like 'moon'`);
  });
});

test("searchMilestones strips bracket/character-class wrappers before synonym expansion", () => {
  // A character class around a synonym term must expand exactly like the
  // bare term (search is token-based, not regex-based).
  assert.deepEqual(core.searchMilestones("[mars]"), core.searchMilestones("mars"));
  assert.deepEqual(core.searchMilestones("(mars*)"), core.searchMilestones("mars"));
});

test("searchMilestones metacharacter queries are deterministic", () => {
  [".*", "[moon]", "moon\\.", "^moon$"].forEach((q) => {
    assert.deepEqual(core.searchMilestones(q), core.searchMilestones(q), `query ${JSON.stringify(q)} is stable across calls`);
  });
});

test("searchMilestones still respects limit with metacharacter-laden queries", () => {
  const results = core.searchMilestones("moon*", 1);
  assert.ok(Array.isArray(results) && results.length <= 1, "limit applies after tokenization");
});

// ---------------------------------------------------------------------------
// Case sensitivity: search lowercases both query and corpus, so case and
// metacharacter mixing must never change results.
// ---------------------------------------------------------------------------

test("searchMilestones is case-insensitive even with metacharacters attached", () => {
  const baseline = core.searchMilestones("moon");
  ["MOON", "Moon", "mOoN", "MOON.", "Moon.", "MOON*"].forEach((q) => {
    assert.deepEqual(core.searchMilestones(q), baseline, `query ${JSON.stringify(q)} matches 'moon' regardless of case`);
  });
  assert.deepEqual(
    core.searchMilestones("MOON[LANDING]"),
    core.searchMilestones("moon landing"),
    "bracketed multi-word query matches regardless of case"
  );
  assert.deepEqual(
    core.searchMilestones("MOON LANDING"),
    core.searchMilestones("moon landing"),
    "multi-word queries are case-insensitive"
  );
});

test("searchMilestones case-insensitive search finds Moon Landing via metacharacter query", () => {
  const results = core.searchMilestones("Moon Landing*");
  const expected = core.MILESTONES.findIndex((m) => m.title === "Moon Landing");
  assert.ok(expected >= 0, "Moon Landing exists in the corpus");
  assert.ok(results.includes(expected), "metacharacter query still finds Moon Landing");
});

// ---------------------------------------------------------------------------
// Missing/null optional fields: the search corpus is built from each
// milestone's title, era, summary, kid, fun, deep, and curriculum tags.
// Tag lookup (used while building the corpus) must tolerate sparse items.
// ---------------------------------------------------------------------------

test("curriculumTagsFor tolerates missing or null optional fields", () => {
  const sparseItems = [
    {},
    { title: null },
    { era: null },
    { title: null, era: null },
    { era: "Nonexistent Era", title: "Not An Override" },
    { era: undefined, title: undefined },
  ];
  sparseItems.forEach((item) => {
    let tags;
    assert.doesNotThrow(() => { tags = core.curriculumTagsFor(item); }, `sparse item ${JSON.stringify(item)} must not throw`);
    assert.ok(Array.isArray(tags), `sparse item ${JSON.stringify(item)} yields an array`);
    tags.forEach((t) => {
      assert.ok(core.CURRICULUM_TAGS.includes(t), `returned tag ${JSON.stringify(t)} is a known curriculum tag`);
    });
  });
});

test("searchMilestones results are always valid milestone indices even for sparse-friendly corpus", () => {
  // Broad queries exercise many documents; every hit must be a real index
  // into MILESTONES (documents are built defensively from optional fields).
  const queries = ["moon", "mars", "ai.", "science", "space*"];
  queries.forEach((q) => {
    const results = core.searchMilestones(q);
    assert.ok(Array.isArray(results), `query ${JSON.stringify(q)} returns an array`);
    results.forEach((idx) => {
      assert.ok(Number.isInteger(idx), `index ${idx} for query ${JSON.stringify(q)} is an integer`);
      assert.ok(idx >= 0 && idx < core.MILESTONES.length, `index ${idx} for query ${JSON.stringify(q)} is in range`);
    });
  });
});