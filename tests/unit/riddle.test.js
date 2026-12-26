const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const core = require("../../timeline-core.js");

const TIMELINE = fs.readFileSync(path.join(__dirname, "..", "..", "timeline.js"), "utf8");

function functionSource(name) {
  const start = TIMELINE.indexOf(`function ${name}(`);
  assert.notEqual(start, -1, `${name} function exists`);
  const end = TIMELINE.indexOf("\n  }", start);
  assert.notEqual(end, -1, `${name} function ends`);
  return TIMELINE.slice(start, end + 4);
}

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

test("empty and small riddle supplies produce only the available rounds", () => {
  const original = core.RIDDLES.slice();
  try {
    core.RIDDLES.splice(0);
    assert.deepEqual(core.makeRiddleGame(5, () => 0), [], "empty supply gives no rounds");

    core.RIDDLES.push(...original.slice(0, 1));
    const one = core.makeRiddleGame(5, () => 0);
    assert.equal(one.length, 1, "one-item supply caps a larger request");
    assert.deepEqual(one[0].clues, original[0].clues);
    assert.equal(one[0].options.length, 4, "a small supply still has a playable option set");

    core.RIDDLES.push(...original.slice(1, 2));
    const two = core.makeRiddleGame(5, () => 0);
    assert.equal(two.length, 2, "two-item supply caps a larger request");
    assert.equal(new Set(two.map((q) => q.answer)).size, 2, "small rounds do not repeat answers");
  } finally {
    core.RIDDLES.splice(0, core.RIDDLES.length, ...original);
  }
});

test("riddle clues render from the first through last hint", () => {
  const q = core.makeRiddleGame(1, () => 0)[0];
  const ctx = {
    riddleQuestions: [q],
    riddlePos: 0,
    riddleScore: 0,
    riddlesProgress: { textContent: "" },
    riddlesClues: {
      innerHTML: "stale",
      children: [],
      appendChild(el) { this.children.push(el); },
      insertBefore(el) { this.children.unshift(el); },
    },
    riddlesFeedback: { hidden: false },
    riddlesNext: { hidden: false },
    riddlesOptions: {
      innerHTML: "stale",
      children: [],
      appendChild(el) { this.children.push(el); },
    },
    document: {
      createElement: () => ({ addEventListener() {} }),
    },
  };
  vm.createContext(ctx);
  vm.runInContext(functionSource("renderRiddle"), ctx);
  ctx.renderRiddle();

  const renderedClues = ctx.riddlesClues.children.slice(1).map((el) => el.textContent);
  assert.equal(renderedClues.length, 3, "all hints render");
  assert.equal(renderedClues[0], q.clues[0], "first hint is included");
  assert.equal(renderedClues[2], q.clues[q.clues.length - 1], "last hint is included");
});

test("repeated guesses are ignored after the first answer", () => {
  const q = { answer: "B", answerIndex: 1, fact: "B happened." };
  const buttons = [0, 1].map(() => ({
    disabled: false,
    classes: [],
    classList: { add(c) { this.owner.classes.push(c); } },
  }));
  buttons.forEach((button) => { button.classList.owner = button; });
  const ctx = {
    riddleAnswered: false,
    riddleScore: 0,
    riddlePos: 0,
    riddleQuestions: [q],
    riddlesOptions: { querySelectorAll: () => buttons },
    riddlesFeedback: { hidden: true, textContent: "" },
    riddlesNext: { hidden: true, textContent: "" },
    NARRATE_ON: false,
  };
  vm.createContext(ctx);
  vm.runInContext(functionSource("answerRiddle"), ctx);
  ctx.answerRiddle(q, 1, buttons[1]);
  ctx.answerRiddle(q, 0, buttons[0]);

  assert.equal(ctx.riddleScore, 1, "a repeat guess cannot score twice");
  assert.deepEqual(buttons.map((b) => b.disabled), [true, true], "all choices lock after answering");
  assert.ok(buttons[1].classes.includes("correct"));
  assert.equal(buttons[0].classes.includes("wrong"), false, "later guesses do not alter feedback");
});

test("riddle answers and options resolve with case and whitespace normalization", () => {
  const normalize = (value) => value.trim().toLocaleLowerCase("en");
  const milestoneTitles = new Map(core.MILESTONES.map((m) => [normalize(m.title), m.title]));

  core.RIDDLES.forEach((r) => {
    const normalizedTitle = milestoneTitles.get(normalize(`  ${r.answer.toUpperCase()}  `));
    assert.equal(normalizedTitle, r.answer, "normalized answer resolves to canonical event: " + r.answer);
    const q = core.makeRiddleGame(core.RIDDLES.length, () => 0).find((round) => round.answer === r.answer);
    assert.ok(q, "riddle is included in a full round: " + r.answer);
    assert.ok(q.options.includes(normalizedTitle), "option uses the canonical milestone title");
    assert.equal(q.options.filter((option) => normalize(` ${option.toUpperCase()} `) === normalize(r.answer)).length,
      1, "case/space-normalized answer occurs once in options");
  });
});
