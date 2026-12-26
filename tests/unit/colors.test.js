const test = require("node:test");
const assert = require("node:assert/strict");
const core = require("../../timeline-core.js");

const M = core.MILESTONES;

test("every event gets its own color string", () => {
  const seen = new Set();
  M.forEach((_, i) => {
    const c = core.eventColor(i);
    assert.match(c, /^hsl\(\d+ \d+% \d+%\)$/, `bad color ${c}`);
    seen.add(c);
  });
  assert.equal(seen.size, M.length, "colors must all differ");
});

test("color alpha variants keep the same hue and stay inside [0,1]", () => {
  const c0 = core.eventColor(5);
  const a0 = core.eventColorAlpha(5, 0.16);
  assert.ok(a0.startsWith(c0.replace(")", "")), `alpha must not shift hue: ${c0} vs ${a0}`);
  assert.match(a0, / \/ 0\.16\)$/);
  assert.doesNotMatch(core.eventColorAlpha(5, 1.4), /NaN/);
});

test("event shades stay inside a consistent perceptual triangle", () => {
  core.EVENT_COLORS.forEach((c) => {
    assert.ok(c.s > 0 && c.s < 100, `saturation out of range: ${JSON.stringify(c)}`);
    assert.ok(c.l > 0 && c.l < 100, `lightness out of range: ${JSON.stringify(c)}`);
    assert.ok(c.h >= 0 && c.h < 360, `hue out of range: ${JSON.stringify(c)}`);
  });
});

test("family relationships: same-era colors differ slightly, cross-era differ a lot", () => {
  const hueOf = (title) => {
    const i = core.MILESTONES.findIndex((m) => m.title === title);
    return core.EVENT_COLORS[i].h;
  };
  // two civilisation events (Writing, Pyramid) should be close in hue
  const civA = hueOf("Writing Invented"), civB = hueOf("Great Pyramid of Giza");
  assert.ok(Math.abs(civA - civB) <= 30, `same-family hues drifted apart: ${civA} vs ${civB}`);
  // cosmic origins (violet family) vs solar system (orange family) must be far apart
  const cosmic = hueOf("The Big Bang"), solar = hueOf("Earth Forms");
  const dist = Math.abs(cosmic - solar);
  assert.ok(Math.min(dist, 360 - dist) > 100, `cross-family hues too close: ${cosmic} vs ${solar}`);
});

test("eraColor falls back to accent for unknown era", () => {
  assert.equal(core.eraColor("Bogus era"), "#38bdf8");
  assert.equal(core.eraColor("Cosmic origins"), core.ERA_COLORS["Cosmic origins"]);
});

test("event colors wrap at the palette boundaries", () => {
  assert.equal(core.eventColor(-1), core.eventColor(M.length - 1));
  assert.equal(core.eventColor(M.length), core.eventColor(0));
  assert.equal(core.eventColor(M.length * 2 + 3), core.eventColor(3));
});

test("alpha colors wrap indices and preserve zero and full opacity", () => {
  const last = core.eventColor(M.length - 1);
  const first = core.eventColor(0);
  assert.equal(core.eventColorAlpha(-1, 0), last.replace(")", " / 0)"));
  assert.equal(core.eventColorAlpha(M.length, 1), first.replace(")", " / 1)"));
});

test("eraColor uses the accent fallback for empty and case-mismatched keys", () => {
  assert.equal(core.eraColor(""), "#38bdf8");
  assert.equal(core.eraColor("cosmic origins"), "#38bdf8");
  assert.equal(core.eraColor("Present"), core.ERA_COLORS.Present);
});

test("eraColor falls back to the accent for null, undefined, and non-string keys", () => {
  assert.equal(core.eraColor(null), "#38bdf8");
  assert.equal(core.eraColor(undefined), "#38bdf8");
  assert.equal(core.eraColor(42), "#38bdf8");
  assert.equal(core.eraColor(null), core.eraColor(undefined));
});

test("eventColor treats empty and null indices as zero and stays deterministic", () => {
  assert.equal(core.eventColor(""), core.eventColor(0));
  assert.equal(core.eventColor(null), core.eventColor(0));
  const c = core.eventColor(7);
  assert.equal(core.eventColor(7), c, "repeat calls must return the same string");
  assert.equal(core.eventColor(7), core.eventColor(7));
});

test("eventColorAlpha is deterministic for identical inputs", () => {
  const a = core.eventColorAlpha(11, 0.42);
  assert.equal(core.eventColorAlpha(11, 0.42), a);
  assert.equal(a, core.eventColorAlpha(11, 0.42));
  assert.notEqual(a, core.eventColorAlpha(12, 0.42), "different events must not share a color");
});

test("eraColor always returns a well-formed six-digit hex color", () => {
  const hex = /^#[0-9a-f]{6}$/i;
  Object.values(core.ERA_COLORS).forEach((c) => assert.match(c, hex, `bad era color ${c}`));
  assert.match(core.eraColor("NoSuchEra"), hex);
  assert.match(core.eraColor(null), hex);
});

test("eventColorAlpha keeps valid hsl formatting across alpha values", () => {
  [0, 0.05, 0.5, 1].forEach((a) => {
    const c = core.eventColorAlpha(2, a);
    assert.match(c, new RegExp("^hsl\\(\\d+ \\d+% \\d+% / " + a + "\\)$"), `bad alpha color ${c}`);
  });
});
