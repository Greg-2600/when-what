const test = require("node:test");
const assert = require("node:assert/strict");
const core = require("../../timeline-core.js");

test("makeRiddleGame produces valid, guessable riddle rounds", () => {
  const qs = core.makeRiddleGame(5);
  assert.equal(qs.length, 5);
  qs.forEach((q) => {
    assert.equal(q.clues.length >= 3, true, "three clues per riddle");
    assert.equal(q.options.length, 4, "four options");
    assert.equal(new Set(q.options).size, 4, "options unique");
    assert.ok(q.options[q.answerIndex] === q.answer, "answerIndex points at answer");
    assert.ok(q.clues.every((cl) => !cl.includes(q.answer)), "clues must not name the answer: " + q.answer);
    assert.ok(q.fact.length > 20, "fact present");
  });
});

test("riddles don't repeat within a round and are supply-bounded", () => {
  const big = core.makeRiddleGame(99);
  const answers = big.map((r) => r.answer);
  assert.equal(new Set(answers).size, answers.length, "no repeated answers in one round");
  assert.equal(big.length, core.RIDDLES.length, "bounded by authored riddles");
});

test("deterministic with a seeded rng", () => {
  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  const a = core.makeRiddleGame(4, rng(11));
  const b = core.makeRiddleGame(4, rng(11));
  assert.deepEqual(a.map((r) => r.answer + r.options.join(",")), b.map((r) => r.answer + r.options.join(",")));
});

test("answers always resolve to real milestones with summaries", () => {
  core.RIDDLES.forEach((r) => {
    const m = core.MILESTONES.find((mm) => mm.title === r.answer);
    assert.ok(m, "riddle answer not a milestone: " + r.answer);
    assert.ok(m.summary.length > 100, "answer event too thin: " + r.answer);
  });
});

test("zero, missing, and negative counts fall back to defaults or the floor", () => {
  assert.equal(core.makeRiddleGame(0).length, 5, "0 is falsy -> default 5");
  assert.equal(core.makeRiddleGame().length, 5, "missing count -> default 5");
  assert.equal(core.makeRiddleGame(null).length, 5, "null count -> default 5");
  assert.equal(core.makeRiddleGame(NaN).length, 5, "NaN count -> default 5");
  assert.equal(core.makeRiddleGame(-7).length, 1, "negative clamps to 1");
});

test("a one-round game is fully guessable", () => {
  const qs = core.makeRiddleGame(1);
  assert.equal(qs.length, 1);
  const q = qs[0];
  assert.equal(q.question, "Who am I?");
  assert.equal(q.clues.length, 3, "authored clue set preserved");
  assert.equal(q.options.length, 4, "four options");
  assert.equal(new Set(q.options).size, 4, "options unique");
  assert.ok(q.options[q.answerIndex] === q.answer, "answerIndex points at answer");
  assert.ok(q.clues.every((cl) => !cl.includes(q.answer)), "clues must not name the answer: " + q.answer);
  assert.ok(q.fact.includes(q.answer), "fact names the answer");
});

test("no round ever ships with a missing or empty field", () => {
  [1, 3, 5].forEach((c) => {
    core.makeRiddleGame(c).forEach((q) => {
      assert.equal(q.question, "Who am I?", "question present");
      assert.ok(Array.isArray(q.clues) && q.clues.length === 3, "clues present");
      assert.ok(q.clues.every((cl) => typeof cl === "string" && cl.length > 0), "clue texts non-empty");
      assert.ok(Array.isArray(q.options) && q.options.length === 4, "options present");
      assert.ok(Number.isInteger(q.answerIndex) && q.answerIndex >= 0 && q.answerIndex < q.options.length,
        "answerIndex in bounds: " + q.answerIndex + "/" + q.options.length);
      assert.equal(typeof q.answer, "string");
      assert.ok(q.answer.length > 0, "answer present");
      assert.equal(typeof q.fact, "string");
      assert.ok(q.fact.length > 0, "fact present");
    });
  });
});

test("repeated default-rng calls stay guessable with no leaked state", () => {
  // the riddles modal re-rolls makeRiddleGame(5) with Math.random on every
  // open; nothing may leak between calls.
  for (let i = 0; i < 25; i++) {
    const qs = core.makeRiddleGame(5);
    assert.equal(qs.length, 5);
    qs.forEach((q) => {
      assert.equal(q.options.length, 4, "four options");
      assert.equal(new Set(q.options).size, 4, "options unique");
      assert.ok(q.options[q.answerIndex] === q.answer, "answerIndex points at answer");
      assert.ok(q.clues.every((cl) => !cl.includes(q.answer)), "clues must not name the answer: " + q.answer);
      assert.ok(core.RIDDLES.some((r) => r.answer === q.answer), "answer comes from the supply");
    });
  }
});

test("a constant rng still yields whole, non-repeating rounds", () => {
  // rng pinned at 0 always draws index 0, so rounds come back in authored
  // order; the game must stay complete and repeat-free anyway.
  const qs = core.makeRiddleGame(4, () => 0);
  assert.equal(qs.length, 4);
  assert.deepEqual(qs.map((q) => q.answer), core.RIDDLES.slice(0, 4).map((r) => r.answer),
    "authored order preserved");
  assert.equal(new Set(qs.map((q) => q.answer)).size, 4, "no repeats");
});

test("returned rounds are copies: mutating them cannot corrupt the supply", () => {
  const qs = core.makeRiddleGame(3);
  qs.forEach((q) => { q.clues.length = 0; q.options.length = 0; });
  core.RIDDLES.forEach((r) => {
    assert.equal(r.clues.length, 3, "authored clues intact: " + r.answer);
  });
  const again = core.makeRiddleGame(3);
  assert.equal(again.length, 3, "supply still feeds new rounds");
  again.forEach((q) => assert.equal(q.clues.length, 3, "fresh rounds come back whole"));
});

test("every authored riddle keeps a full, secret-preserving clue set", () => {
  core.RIDDLES.forEach((r) => {
    assert.equal(r.clues.length, 3, "three clues authored: " + r.answer);
    r.clues.forEach((cl) => assert.ok(typeof cl === "string" && cl.length > 0, "clue text present"));
    assert.ok(r.clues.every((cl) => !cl.includes(r.answer)), "clues must not name the answer: " + r.answer);
  });
});
