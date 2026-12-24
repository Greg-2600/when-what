const test = require("node:test");
const assert = require("node:assert/strict");
const core = require("../../timeline-core.js");

const M = core.MILESTONES;
const ageOf = (title) => M.find((m) => m.title === title).yearsAgo;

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
