const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const core = require("../../timeline-core.js");

const M = core.MILESTONES;
const ageOf = (title) => M.find((m) => m.title === title).yearsAgo;

const TIMELINE = fs.readFileSync(path.join(__dirname, "..", "..", "timeline.js"), "utf8");

/** deterministic rng: cycles a simple LCG */
function seededRng(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

test("makeQuiz returns the requested number of questions (bounded by the event supply)", () => {
  assert.equal(core.makeQuiz(5, seededRng(1)).length, 5);
  assert.equal(core.makeQuiz(1, seededRng(2)).length, 1);
  const big = core.makeQuiz(99, seededRng(3)); // as many as the event supply can feed
  assert.ok(big.length >= 25 && big.length <= 105, "supply-bounded: " + big.length);
});

test("makeQuiz respects an era filter (teacher packs)", () => {
  const qs = core.makeQuiz(5, null, (m) => m.era === "Biblical");
  assert.ok(qs.length >= 2, "biblical pool feeds questions: " + qs.length);
  const titles = new Set(qs.flatMap((q) => q.options));
  titles.forEach((t) => assert.ok(core.LEARN_MORE[t] !== undefined, "title from data"));
  qs.flatMap((q) => q.options).forEach((o) => {
    const m = core.MILESTONES.find((mm) => mm.title === o);
    assert.equal(m.era, "Biblical", "option outside filter: " + o);
  });
});

test("'which came first?' questions are always answerable and correct", () => {
  const qs = core.makeQuiz(9, seededRng(7));
  qs.filter((q) => q.type === "which-first").forEach((q) => {
    assert.ok(q.options.length === 2, "two options");
    assert.notEqual(q.options[0], q.options[1], "distinct options");
    const answer = q.options[q.answerIndex];
    assert.equal(answer, q.answer, "answerIndex matches answer string");
    const a0 = ageOf(q.options[0]), a1 = ageOf(q.options[1]);
    assert.equal(q.answer, a0 > a1 ? q.options[0] : q.options[1], "the answer is truly the older event");
    assert.ok(q.fact.includes(q.answer), "feedback names the winner");
  });
});

test("'pick oldest' questions put the true oldest among the options", () => {
  const qs = core.makeQuiz(9, seededRng(42));
  qs.filter((q) => q.type === "pick-oldest").forEach((q) => {
    assert.equal(q.options.length, 3, "three options");
    const ages = q.options.map((t) => ageOf(t));
    assert.equal(q.answer, q.options[ages.indexOf(Math.max(...ages))], "fact-checkable");
    assert.equal(q.answer, q.options[q.answerIndex]);
  });
});

test("quiz questions stay within the 23-event supply without duplicates per round", () => {
  const qs = core.makeQuiz(5, seededRng(99));
  const mentioned = new Set();
  qs.forEach((q) => q.options.forEach((o) => mentioned.add(o)));
  assert.ok(mentioned.size <= 23, "never invents events");
  // options inside a single question never repeat
  qs.forEach((q) => assert.equal(new Set(q.options).size, q.options.length));
});

test("makeOrderQuiz returns well-formed ordering questions", () => {
  const qs = core.makeOrderQuiz(3, seededRng(11));
  assert.ok(qs.length >= 1);
  qs.forEach((q) => {
    assert.equal(q.type, "order");
    assert.equal(q.options.length, 4);
    assert.equal(q.correctOrder.length, 4);
    assert.equal(new Set(q.options).size, 4);
    // correctOrder must be a permutation of options
    const sortedOpts = q.options.slice().sort();
    const sortedCorrect = q.correctOrder.slice().sort();
    assert.deepEqual(sortedOpts, sortedCorrect);
  });
});

test("makeImageQuiz returns well-formed image questions", () => {
  const qs = core.makeImageQuiz(5, seededRng(21));
  assert.ok(qs.length >= 1);
  qs.forEach((q) => {
    assert.equal(q.type, "image-quiz");
    assert.ok(Array.isArray(q.options) && q.options.length >= 2);
    assert.equal(q.options[q.answerIndex], q.answer);
    assert.ok(q.eventTitle);
  });
});

test("makeEraQuiz returns well-formed era-matching questions", () => {
  const qs = core.makeEraQuiz(5, seededRng(7));
  assert.equal(qs.length, 5);
  qs.forEach((q) => {
    assert.equal(q.type, "era-match");
    assert.ok(Array.isArray(q.options) && q.options.length >= 2);
    assert.ok(q.options.indexOf(q.answer) !== -1);
    assert.equal(q.options[q.answerIndex], q.answer);
    assert.ok(q.fact && q.fact.length > 10);
  });
});

test("quiz with default rng still yields well-formed questions", () => {
  for (let i = 0; i < 20; i++) {
    core.makeQuiz(5).forEach((q) => {
      assert.ok(Array.isArray(q.options) && q.options.length >= 2);
      assert.ok(q.answer, "answer present");
      assert.ok(q.fact && q.fact.length > 10, "fact present");
    });
  }
});

test("slugify produces clean URL slugs", () => {
  assert.equal(core.slugify("Moon Landing"), "moon-landing");
  assert.equal(core.slugify("Internet & World Wide Web"), "internet-and-world-wide-web");
  assert.equal(core.slugify("Great Pyramid of Giza"), "great-pyramid-of-giza");
  assert.equal(core.slugify("Fall of Rome / Middle Ages"), "fall-of-rome-middle-ages");
  assert.equal(core.slugify("The Milky Way!!!"), "the-milky-way");
});

test("slugs are unique across every milestone (perm_safe permalink map)", () => {
  const slugs = M.map((m) => core.slugify(m.title));
  assert.equal(new Set(slugs).size, M.length, "slug collision detected");
  slugs.forEach((s) => assert.match(s, /^[a-z0-9-]+$/, "slugs must be URL-safe"));
});

test("quiz generators return empty arrays for empty pools", () => {
  const none = () => false;
  assert.deepEqual(core.makeQuiz(5, seededRng(1), none), []);
  assert.deepEqual(core.makeOrderQuiz(4, seededRng(1), none), []);
  assert.deepEqual(core.makeImageQuiz(5, seededRng(1), none), []);
  assert.deepEqual(core.makeEraQuiz(5, seededRng(1), none), []);
});

test("tiny pools starve the multi-event quiz types", () => {
  // the only "Present" milestone: too few events for a two-event question
  const present = (m) => m.era === "Present";
  assert.deepEqual(core.makeQuiz(5, seededRng(1), present), []);
  assert.deepEqual(core.makeOrderQuiz(4, seededRng(1), present), []);
  assert.deepEqual(core.makeImageQuiz(5, seededRng(1), present), []);
  // era quizzes need only one event per question, so a single-event pool still yields one
  const eraQs = core.makeEraQuiz(5, seededRng(1), present);
  assert.equal(eraQs.length, 1);
  assert.ok(eraQs[0].options.includes(eraQs[0].answer));
});

test("zero, negative, and missing counts fall back to defaults or the floor", () => {
  assert.equal(core.makeQuiz(0, seededRng(1)).length, 5, "0 is falsy -> default 5");
  assert.equal(core.makeQuiz(null, seededRng(1)).length, 5);
  assert.equal(core.makeQuiz(-7, seededRng(1)).length, 1, "negative clamps to 1");
  assert.equal(core.makeOrderQuiz(0, seededRng(1)).length, 4);
});

test("a two-event pool yields exactly one which-first question", () => {
  const titles = ["Solomon's Temple", "The Second Temple Falls"];
  const filter = (m) => titles.includes(m.title);
  const qs = core.makeQuiz(5, seededRng(1), filter);
  assert.equal(qs.length, 1);
  assert.equal(qs[0].type, "which-first");
  assert.deepEqual(qs[0].options.slice().sort(), titles.slice().sort());
});

test("seeded rounds are reproducible and seeds actually change output", () => {
  // same seed -> identical rounds
  assert.deepEqual(core.makeQuiz(5, seededRng(42)), core.makeQuiz(5, seededRng(42)));
  assert.deepEqual(core.makeOrderQuiz(3, seededRng(5)), core.makeOrderQuiz(3, seededRng(5)));
  assert.deepEqual(core.makeImageQuiz(3, seededRng(9)), core.makeImageQuiz(3, seededRng(9)));
  assert.deepEqual(core.makeEraQuiz(4, seededRng(13)), core.makeEraQuiz(4, seededRng(13)));
  // different seeds -> different rounds
  assert.notDeepEqual(core.makeQuiz(5, seededRng(42)), core.makeQuiz(5, seededRng(43)));
  assert.notDeepEqual(core.makeOrderQuiz(3, seededRng(5)), core.makeOrderQuiz(3, seededRng(6)));
  assert.notDeepEqual(core.makeImageQuiz(3, seededRng(9)), core.makeImageQuiz(3, seededRng(10)));
  assert.notDeepEqual(core.makeEraQuiz(4, seededRng(13)), core.makeEraQuiz(4, seededRng(14)));
});

test("a degenerate constant rng makes order and image quizzes bail out empty", () => {
  // a constant rng can never draw four distinct events; the guards must stop, not spin forever
  assert.deepEqual(core.makeOrderQuiz(3, () => 0.5), []);
  assert.deepEqual(core.makeImageQuiz(3, () => 0.5), []);
});

test("a cycling rng picks exactly the events it points at", () => {
  const L = M.length;
  const draws = [0, Math.floor(0.25 * L), Math.floor(0.5 * L), Math.floor(0.75 * L)];
  assert.equal(new Set(draws).size, 4, "test needs four distinct pool positions");
  const vals = draws.map((i) => (i + 0.5) / L); // rng() * pool.length lands on position i
  let step = 0;
  const qs = core.makeQuiz(1, () => vals[step++ % vals.length]);
  assert.equal(qs.length, 1);
  assert.deepEqual(qs[0].options.slice().sort(), [M[draws[0]].title, M[draws[1]].title].sort());
});

test("one makeQuiz round never reuses an event across its questions", () => {
  const qs = core.makeQuiz(60, seededRng(3));
  const mentioned = qs.flatMap((q) => q.options);
  assert.equal(new Set(mentioned).size, mentioned.length, "events reused across questions");
  const titleSet = new Set(M.map((m) => m.title));
  mentioned.forEach((t) => assert.ok(titleSet.has(t), "option is a real event: " + t));
});

test("image quiz options are exactly four and always include the event itself", () => {
  const qs = core.makeImageQuiz(8, seededRng(21));
  qs.forEach((q) => {
    assert.equal(q.options.length, 4, "one correct + three distractors");
    assert.equal(new Set(q.options).size, 4);
    assert.ok(q.options.includes(q.eventTitle));
    assert.equal(q.answer, q.eventTitle);
    assert.equal(q.options[q.answerIndex], q.eventTitle);
    const src = M.find((m) => m.title === q.eventTitle);
    assert.equal(q.fact, src.summary.slice(0, 120) + "…");
  });
  assert.equal(new Set(qs.map((q) => q.eventTitle)).size, qs.length, "no event repeats as the answer");
});

test("era quiz options stay inside the era list and never offer Present", () => {
  const eraNames = Object.keys(core.ERA_COLORS).filter((e) => e !== "Present");
  const qs = core.makeEraQuiz(20, seededRng(7));
  qs.forEach((q) => {
    assert.ok(q.options.length >= 2 && q.options.length <= 4);
    assert.equal(new Set(q.options).size, q.options.length);
    q.options.forEach((o) => {
      assert.ok(eraNames.includes(o), "option is a real era: " + o);
      assert.notEqual(o, "Present");
    });
    assert.ok(q.answerIndex >= 0 && q.answerIndex < q.options.length);
    assert.ok(q.fact.includes(q.answer), "feedback names the era");
  });
  // asking far beyond the pool just caps at the pool size
  const limited = core.makeEraQuiz(1000, seededRng(7), (m) => m.era === "Biblical");
  assert.ok(limited.length >= 2 && limited.length <= 18, "bounded by pool: " + limited.length);
  assert.equal(new Set(limited.map((q) => q.question.split("  ")[1])).size, limited.length);
});

test("order quiz correctOrder is oldest-first and events are not reused", () => {
  const qs = core.makeOrderQuiz(6, seededRng(11));
  qs.forEach((q) => {
    const ages = q.correctOrder.map(ageOf);
    ages.forEach((a, i) => {
      if (i > 0) assert.ok(ages[i - 1] >= a, "oldest first");
    });
    assert.equal(q.answer, q.correctOrder.join(" → "));
    assert.equal(q.fact, q.correctOrder[0] + " is the oldest of the four.");
  });
  const mentioned = qs.flatMap((q) => q.options);
  assert.equal(new Set(mentioned).size, mentioned.length, "events reused across questions");
});

test("answerIndex always lands inside the options array", () => {
  [1, 2, 3, 5, 8, 13, 21, 32].forEach((s) => {
    [core.makeQuiz(6, seededRng(s)), core.makeImageQuiz(3, seededRng(s)), core.makeEraQuiz(3, seededRng(s))]
      .forEach((qs) => qs.forEach((q) => {
        assert.ok(Number.isInteger(q.answerIndex));
        assert.ok(q.answerIndex >= 0 && q.answerIndex < q.options.length,
          "answerIndex in bounds: " + q.answerIndex + "/" + q.options.length);
        assert.equal(q.options[q.answerIndex], q.answer);
      }));
  });
});

test("question feedback names the events it compares", () => {
  const qs = core.makeQuiz(8, seededRng(7));
  qs.filter((q) => q.type === "which-first").forEach((q) => {
    assert.ok(q.fact.includes(q.options[0]) && q.fact.includes(q.options[1]),
      "both events named in feedback");
  });
  qs.filter((q) => q.type === "pick-oldest").forEach((q) => {
    assert.ok(q.fact.includes(q.answer), "winner named in feedback");
  });
});

test("slugify handles empty, punctuation-only, and accented input", () => {
  assert.equal(core.slugify(""), "");
  assert.equal(core.slugify("   "), "");
  assert.equal(core.slugify("!!!"), "");
  assert.equal(core.slugify("---"), "");
  assert.equal(core.slugify("A & B"), "a-and-b");
  assert.equal(core.slugify("  Lots   Of   Space  "), "lots-of-space");
  assert.equal(core.slugify("Café au Lait"), "caf-au-lait");
});

/* -------------------------------------------------------------
   Pool-boundary and invalid-input edge cases (issue #49).
   Characterization tests: they document the shipped behavior,
   including quirks, without changing production code.
   ------------------------------------------------------------- */

/** the first n milestone titles, in data order */
function poolTitles(n) {
  return M.slice(0, n).map((m) => m.title);
}

/** filter selecting exactly the first n milestones */
function titleFilter(n) {
  const titles = poolTitles(n);
  return (m) => titles.includes(m.title);
}

/** rng walking pool positions 0,1,2,... in order (fresh draws never retry) */
function cyclingRng(poolLength) {
  let step = 0;
  return () => {
    const v = ((step % poolLength) + 0.5) / poolLength;
    step += 1;
    return v;
  };
}

test("makeQuiz length follows the pool-size boundaries (2 per which-first, 3 per pick-oldest)", () => {
  const expectations = [
    [1, 0, []], // floor(1/2) = 0 rounds allowed
    [2, 1, ["which-first"]],
    [3, 1, ["which-first"]], // floor(3/2) = 1 round
    [4, 1, ["which-first"]], // round 2 would need 3 more events than the pool can spare
    [5, 2, ["which-first", "pick-oldest"]], // 2 + 3 = 5: the pool is consumed exactly
    [8, 3, ["which-first", "pick-oldest", "which-first"]], // 2+3+2 = 7; a 4th would need 10
  ];
  expectations.forEach(([poolSize, wantLen, wantTypes]) => {
    const qs = core.makeQuiz(50, cyclingRng(poolSize), titleFilter(poolSize));
    assert.equal(qs.length, wantLen, "pool " + poolSize);
    assert.deepEqual(qs.map((q) => q.type), wantTypes, "pool " + poolSize);
  });
  // a five-event pool is consumed exactly: every event appears once
  const qs5 = core.makeQuiz(50, cyclingRng(5), titleFilter(5));
  assert.deepEqual(qs5.flatMap((q) => q.options).slice().sort(), poolTitles(5).slice().sort());
});

test("makeOrderQuiz needs four fresh events per question (pool/4 boundary)", () => {
  [[1, 0], [2, 0], [3, 0], [4, 1], [5, 1], [8, 2]].forEach(([poolSize, want]) => {
    const qs = core.makeOrderQuiz(50, cyclingRng(poolSize), titleFilter(poolSize));
    assert.equal(qs.length, want, "pool " + poolSize);
    qs.forEach((q) => assert.equal(q.options.length, 4));
  });
  // at exactly four events the single question must use the whole pool
  const qs4 = core.makeOrderQuiz(50, cyclingRng(4), titleFilter(4));
  assert.deepEqual(qs4[0].options.slice().sort(), poolTitles(4).slice().sort());
});

test("makeImageQuiz also caps at pool/4 and consumes the pool at size four", () => {
  [[3, 0], [4, 1], [5, 1], [8, 2]].forEach(([poolSize, want]) => {
    const qs = core.makeImageQuiz(50, cyclingRng(poolSize), titleFilter(poolSize));
    assert.equal(qs.length, want, "pool " + poolSize);
    qs.forEach((q) => assert.equal(q.options.length, 4));
  });
  const qs4 = core.makeImageQuiz(50, cyclingRng(4), titleFilter(4));
  assert.deepEqual(qs4[0].options.slice().sort(), poolTitles(4).slice().sort(),
    "one correct + three distractors = the whole pool");
});

test("makeEraQuiz yields one question per pool event, up to the pool size", () => {
  [[1, 1], [2, 2], [3, 3], [5, 5]].forEach(([poolSize, want]) => {
    const qs = core.makeEraQuiz(50, cyclingRng(poolSize), titleFilter(poolSize));
    assert.equal(qs.length, want, "pool " + poolSize);
    assert.equal(new Set(qs.map((q) => q.question)).size, want, "one question per distinct event");
  });
});

test("duplicate yearsAgo: a which-first tie makes the second-drawn event the answer", () => {
  const titles = poolTitles(2);
  const saved = [M[0].yearsAgo, M[1].yearsAgo];
  try {
    M[0].yearsAgo = 42;
    M[1].yearsAgo = 42;
    const qs = core.makeQuiz(1, cyclingRng(2), titleFilter(2));
    assert.equal(qs.length, 1);
    const q = qs[0];
    assert.equal(q.type, "which-first");
    assert.deepEqual(q.options, titles, "draw order follows the cycling rng");
    assert.equal(q.answer, titles[1], "a tie resolves to the second-drawn event");
    assert.equal(q.answerIndex, 1);
    assert.ok(q.fact.includes("Present"), "the zero gap formats as 'Present': " + q.fact);
  } finally {
    M[0].yearsAgo = saved[0];
    M[1].yearsAgo = saved[1];
  }
});

test("duplicate yearsAgo: a pick-oldest tie keeps the first-drawn of the tied pair", () => {
  const titles = poolTitles(5);
  const saved = M.slice(0, 5).map((m) => m.yearsAgo);
  try {
    M[0].yearsAgo = 10;
    M[1].yearsAgo = 5;
    M[2].yearsAgo = 100; // tied max, drawn first among the picks
    M[3].yearsAgo = 100; // tied max, drawn second
    M[4].yearsAgo = 1;
    const qs = core.makeQuiz(2, cyclingRng(5), titleFilter(5));
    assert.equal(qs.length, 2);
    assert.equal(qs[0].type, "which-first");
    assert.equal(qs[1].type, "pick-oldest");
    const q = qs[1];
    assert.deepEqual(q.options, [titles[2], titles[3], titles[4]]);
    assert.equal(q.answer, titles[2], "the first-drawn of the tied pair wins");
    assert.equal(q.answerIndex, 0);
    assert.ok(q.fact.includes("Present"), "the tied runner-up leaves a zero gap: " + q.fact);
  } finally {
    M.slice(0, 5).forEach((m, i) => { m.yearsAgo = saved[i]; });
  }
});

test("duplicate yearsAgo: the order quiz keeps tied events adjacent at the front", () => {
  const titles = poolTitles(4);
  const saved = M.slice(0, 4).map((m) => m.yearsAgo);
  try {
    M[0].yearsAgo = 50;
    M[1].yearsAgo = 50;
    M[2].yearsAgo = 20;
    M[3].yearsAgo = 5;
    const qs = core.makeOrderQuiz(1, cyclingRng(4), titleFilter(4));
    assert.equal(qs.length, 1);
    const ages = qs[0].correctOrder.map((t) => M.find((m) => m.title === t).yearsAgo);
    ages.forEach((a, i) => {
      if (i > 0) assert.ok(ages[i - 1] >= a, "oldest first, ties allowed");
    });
    assert.deepEqual(qs[0].correctOrder.slice(0, 2).slice().sort(), [titles[0], titles[1]].sort(),
      "the tied pair leads the ordering");
    assert.equal(qs[0].answer, qs[0].correctOrder.join(" → "));
  } finally {
    M.slice(0, 4).forEach((m, i) => { m.yearsAgo = saved[i]; });
  }
});

test("which-first feedback embeds the signed gap (younger minus older) as it ships today", () => {
  const qs = core.makeQuiz(4, seededRng(7));
  const firsts = qs.filter((q) => q.type === "which-first");
  assert.ok(firsts.length >= 1, "round includes a which-first");
  firsts.forEach((q) => {
    const ages = q.options.map(ageOf);
    const winnerAge = Math.max(...ages);
    const loserAge = Math.min(...ages);
    assert.notEqual(winnerAge, loserAge, "real data has no duplicate yearsAgo");
    assert.ok(q.fact.includes(core.formatTime(loserAge - winnerAge)),
      "fact embeds the negative gap: " + q.fact);
  });
});

test("count coercion: numeric strings, floats, and NaN hit the clamp or fall back", () => {
  assert.equal(core.makeQuiz("3", seededRng(1)).length, 3, "numeric string coerces");
  assert.equal(core.makeQuiz(2.5, seededRng(1)).length, 3, "k < 2.5 runs three rounds");
  assert.equal(core.makeQuiz(NaN, seededRng(1)).length, 5, "NaN is falsy -> default 5");
  assert.deepEqual(core.makeQuiz("abc", seededRng(1)), [], "NaN round count -> no questions");
  assert.deepEqual(core.makeOrderQuiz("abc", seededRng(1)), []);
  assert.deepEqual(core.makeImageQuiz("abc", seededRng(1)), []);
  assert.deepEqual(core.makeEraQuiz("abc", seededRng(1)), []);
  assert.equal(core.makeOrderQuiz(2.9, seededRng(1)).length, 3);
  assert.equal(core.makeImageQuiz(2.9, seededRng(1)).length, 3);
});

test("an Infinity count exhausts the supply to the maximum question count", () => {
  const qs = core.makeQuiz(Infinity, seededRng(9));
  // supply oracle: which-first needs 2 fresh events, pick-oldest needs 3, alternating
  let used = 0;
  let k = 0;
  while (used + (k % 2 === 0 ? 2 : 3) <= M.length) {
    used += (k % 2 === 0 ? 2 : 3);
    k += 1;
  }
  assert.equal(qs.length, k, "capped by the event supply, not by the request");
  const mentioned = qs.flatMap((q) => q.options);
  assert.equal(new Set(mentioned).size, mentioned.length, "no event repeats");
  assert.ok(mentioned.length <= M.length, "never invents events");
});

test("non-function filters are ignored and fall back to the full pool", () => {
  assert.equal(core.makeQuiz(2, seededRng(1), "nope").length, 2);
  assert.equal(core.makeQuiz(2, seededRng(1), null).length, 2);
  assert.equal(core.makeQuiz(2, seededRng(1), undefined).length, 2);
  assert.equal(core.makeEraQuiz(3, seededRng(1), 42).length, 3);
  assert.equal(core.makeOrderQuiz(1, seededRng(1), {}).length, 1);
  assert.equal(core.makeImageQuiz(1, seededRng(1), []).length, 1);
  const titleSet = new Set(M.map((m) => m.title));
  core.makeQuiz(3, seededRng(4), "not a filter").forEach((q) => {
    q.options.forEach((o) => assert.ok(titleSet.has(o), "option is a real event: " + o));
  });
});

test("rng output outside [0,1) throws instead of fabricating an event", () => {
  // an out-of-range draw indexes past (or before) the pool; the next draw must
  // succeed so the generator fails fast with a TypeError instead of spinning
  let n1 = 0;
  const above = () => { n1 += 1; return n1 === 1 ? 1.0 : 0.25; };
  assert.throws(() => core.makeQuiz(1, above), TypeError, "rng() === 1.0");
  let n2 = 0;
  const below = () => { n2 += 1; return n2 === 1 ? -0.5 : 0.25; };
  assert.throws(() => core.makeQuiz(1, below), TypeError, "rng() < 0");
});

/* -------------------------------------------------------------
   Page-side quiz scoring (timeline.js), exercised offline by
   extracting the real functions into a vm sandbox with DOM stubs
   (same pattern as tests/unit/timeline-page-edge.test.js).
   ------------------------------------------------------------- */

function functionSource(name) {
  const start = TIMELINE.indexOf(`function ${name}(`);
  assert.notEqual(start, -1, `${name} function exists`);
  const end = TIMELINE.indexOf("\n}\n", start);
  assert.notEqual(end, -1, `${name} function ends`);
  return TIMELINE.slice(start, end + 2);
}

function quizNextListenerSource() {
  const m = TIMELINE.match(/quizNext\.addEventListener\("click", function \(\) \{[\s\S]*?\n\}\);/);
  assert.ok(m, "quizNext click listener exists");
  return m[0];
}

/** sandbox with the real answerQuiz() bound to stubbed quiz DOM state */
function answerQuizHarness(numButtons, questions, pos) {
  const buttons = [];
  for (let i = 0; i < numButtons; i += 1) {
    const added = [];
    buttons.push({ disabled: false, added, classList: { add: (c) => added.push(c) } });
  }
  const ctx = {
    buttons,
    quizOptions: { querySelectorAll: () => buttons },
    quizProgress: { textContent: "" },
    quizFeedback: { hidden: true, textContent: "" },
    quizNext: { hidden: true, textContent: "" },
    quizScore: 0,
    teacherModeActive: false,
    teacherScores: [],
    quizPos: pos || 0,
    quizQuestions: questions || [],
  };
  vm.createContext(ctx);
  vm.runInContext(functionSource("answerQuiz"), ctx);
  return ctx;
}

/** sandbox with the real quizNext click listener; fires it and returns state */
function quizNextHarness(score, total, pos) {
  const ctx = {
    quizPos: pos,
    quizScore: score,
    quizQuestions: new Array(total).fill(null),
    quizProgress: { textContent: "" },
    quizQuestion: { textContent: "" },
    quizOptions: { innerHTML: "stale", appendChild: (el) => { ctx.appended = el; } },
    quizFeedback: { hidden: false },
    quizNext: {
      hidden: false,
      addEventListener: (_evt, fn) => { ctx.onadv = fn; },
    },
    document: {
      createElement: () => ({
        addEventListener: () => { /* the New quiz button is never clicked here */ },
      }),
    },
    renderQuizQuestion: () => { ctx.rendered = (ctx.rendered || 0) + 1; },
    openQuiz: () => { ctx.openQuizCalled = true; },
    rendered: 0,
    appended: null,
    openQuizCalled: false,
  };
  vm.createContext(ctx);
  vm.runInContext(quizNextListenerSource(), ctx);
  ctx.onadv();
  return ctx;
}

test("answerQuiz: a correct click scores one point, locks the buttons, and offers Next", () => {
  const q = {
    type: "which-first",
    question: "Which happened FIRST?",
    answer: "B",
    answerIndex: 1,
    fact: "B came first!",
  };
  const ctx = answerQuizHarness(3, [q, q, q], 0);
  ctx.answerQuiz(q, 1, ctx.buttons[1]);
  assert.equal(ctx.quizScore, 1);
  ctx.buttons.forEach((b) => assert.equal(b.disabled, true, "every option locks after answering"));
  assert.ok(ctx.buttons[1].added.includes("correct"), "the true answer is highlighted");
  assert.equal(ctx.buttons[0].added.includes("wrong"), false);
  assert.equal(ctx.quizFeedback.hidden, false);
  assert.ok(ctx.quizFeedback.textContent.startsWith("✔ Correct! "));
  assert.ok(ctx.quizFeedback.textContent.endsWith("B came first!"));
  assert.equal(ctx.quizNext.textContent, "Next question ▶", "questions remain");
  assert.equal(ctx.quizProgress.textContent, "Question 1 of 3 · Score 1");
});

test("answerQuiz: invalid answer inputs never score and are marked wrong", () => {
  const q = { type: "pick-oldest", question: "Q", answer: "B", answerIndex: 1, fact: "B is oldest." };
  [-1, 3, 99, 1.5, NaN, "1", null, undefined].forEach((bad) => {
    const ctx = answerQuizHarness(3, [q], 0);
    ctx.answerQuiz(q, bad, ctx.buttons[0]);
    assert.equal(ctx.quizScore, 0, "bad answer " + String(bad) + " must not score");
    assert.ok(ctx.buttons[1].added.includes("correct"), "the true answer is revealed");
    assert.ok(ctx.buttons[0].added.includes("wrong"), "the clicked wrong option is flagged");
    assert.ok(ctx.quizFeedback.textContent.startsWith("✘ Not quite — "));
    assert.equal(ctx.quizNext.textContent, "See result ▶", "single question -> see result");
    assert.equal(ctx.teacherScores.length, 0, "teacher mode off by default");
  });
});

test("answerQuiz: teacher mode records a 1/0 row per answer", () => {
  const q = { question: "Q1", answer: "B", answerIndex: 1, fact: "f" };
  const ctx = answerQuizHarness(2, [q], 0);
  ctx.teacherModeActive = true;
  ctx.answerQuiz(q, 1, ctx.buttons[0]);
  ctx.answerQuiz(q, 0, ctx.buttons[1]);
  // rows come from the vm realm, so normalize prototypes before a strict compare
  const rows = ctx.teacherScores.map((s) => ({ q: s.q, a: s.a, score: s.score }));
  assert.deepEqual(rows, [
    { q: "Q1", a: "B", score: 1 },
    { q: "Q1", a: "B", score: 0 },
  ]);
});

test("quiz result screen: perfect / solid / explore thresholds at the boundaries", () => {
  const cases = [
    [4, 4, "perfect"], // full score wins even though 4 >= 4/2 also holds
    [2, 4, "solid"], // exactly half of an even round
    [1, 4, "explore"], // just below half
    [5, 5, "perfect"],
    [3, 5, "solid"], // half rounds up: 3 >= 2.5
    [2, 5, "explore"], // 2 < 2.5
    [1, 1, "perfect"], // a single question can only be perfect
    [1, 2, "solid"], // exactly half of two
    [2, 3, "solid"],
    [1, 3, "explore"],
    [0, 3, "explore"], // a blank round still lands on a message
  ];
  cases.forEach(([score, total, band]) => {
    const ctx = quizNextHarness(score, total, total - 1);
    const text = ctx.quizQuestion.textContent;
    assert.ok(text.startsWith(score + "/" + total + " — "), "header for " + score + "/" + total + ": " + text);
    if (band === "perfect") {
      assert.ok(text.includes("perfect! You are a time traveller."), text);
    } else if (band === "solid") {
      assert.ok(text.includes("solid work, historian!"), text);
      assert.equal(text.includes("perfect!"), false, text);
    } else {
      assert.ok(text.includes("a reason to keep exploring"), text);
    }
    assert.equal(ctx.quizProgress.textContent, "Score " + score + " / " + total);
    assert.equal(ctx.quizFeedback.hidden, true);
    assert.equal(ctx.quizNext.hidden, true);
    assert.equal(ctx.quizOptions.innerHTML, "", "options are cleared");
    assert.equal(ctx.appended.textContent, "🔁 New quiz", "retry button offered");
    assert.equal(ctx.openQuizCalled, false, "retry is wired, not fired");
  });
});

test("quiz Next mid-round advances and re-renders instead of showing the result", () => {
  const ctx = quizNextHarness(1, 3, 0);
  assert.equal(ctx.quizPos, 1, "position advanced");
  assert.equal(ctx.rendered, 1, "next question rendered");
  assert.equal(ctx.quizQuestion.textContent, "", "result text untouched");
  assert.equal(ctx.quizNext.hidden, false, "Next stays visible mid-round");
});
