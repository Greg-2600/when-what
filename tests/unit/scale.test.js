const test = require("node:test");
const assert = require("node:assert/strict");
const core = require("../../timeline-core.js");

const DEEP_MAX = core.MAX_YEARS;
const CIVIL_MAX = core.HUMAN_MAX;
const M = core.MILESTONES;
const frac = (ya, max) => core.fracFor(ya, max);

test("Deep-time scale pins the extremes", () => {
  assert.equal(frac(DEEP_MAX), 0, "Big Bang must sit at the far left");
  assert.equal(frac(0), 1, "Present must sit at the far right");
  assert.equal(core.fracFor(0, CIVIL_MAX), 1, "Present at far right in civilization view");
});

test("Deep-time scale is monotonically increasing for every visible event", () => {
  const fracs = M.map((m) => (m.yearsAgo < 0 ? 1 : frac(m.yearsAgo)));
  fracs.forEach((f) => assert.ok(f !== null && f >= 0 && f <= 1, "frac out of range"));
  // past events must be strictly increasing; future events (all clamped to 1) come last
  const pastFracs = fracs.filter((f, i) => M[i].yearsAgo >= 0);
  for (let i = 1; i < pastFracs.length; i++) {
    assert.ok(pastFracs[i] >= pastFracs[i - 1], `frac not increasing at past #${i}`);
  }
});

test("Civilization view excludes pre-agriculture events and the Biblical/Powers tracks outright", () => {
  M.forEach((m) => {
    const expected = m.yearsAgo <= CIVIL_MAX && m.era !== "Biblical" && m.era !== "World Powers";
    assert.equal(core.visibleInCivilization(m), expected, m.title + " visibility");
  });
  const included = M.filter((m) => core.visibleInCivilization(m));
  assert.equal(included.length, 292, "should be exactly 292 civilization events");
});

test("Civilization view is monotonically increasing and well spread", () => {
  const base = M.filter((m) => core.visibleInCivilization(m) && m.yearsAgo >= 0).map((m) => frac(m.yearsAgo, CIVIL_MAX));
  for (let i = 1; i < base.length; i++) assert.ok(base[i] > base[i - 1]);
  // the middle event of the view should fall near the middle of the line
  const mid = Math.floor(base.length / 2);
  assert.ok(Math.abs(base[mid] - 0.5) < 0.25, `timeline centre off: ${base[mid]}`);
});

test("earlier events are far from each other; recent ones still readable", () => {
  // Big Bang → first stars gap should be visually tiny (log compresses old time)
  const bb = M[0], stars = M[1];
  assert.ok(frac(stars.yearsAgo) - frac(bb.yearsAgo) < 0.005, "old events stay clustered");
  // Internet → Modern gap should be large so the modern era is readable
  const internet = M.find((m) => m.title.includes("Internet"));
  const gap = frac(0) - frac(internet.yearsAgo);
  assert.ok(gap > 0.15, `recent era too compressed: ${gap}`);
});

test("xPosition stays stable and equivalent to fracFor in deep view", () => {
  M.filter((m) => m.yearsAgo >= 0).forEach((m) => {
    assert.ok(Math.abs(core.xPosition(m.yearsAgo) - frac(m.yearsAgo)) < 1e-12);
  });
});

test("fracFor rejects events beyond the view window instead of wrapping", () => {
  assert.equal(frac(13_800_000_001), null);
});

/* --- Edge cases (issue #56) ------------------------------------------ */

test("earliest/latest boundary timestamps pin the endpoints of both views", () => {
  // deep view: present and Big Bang map exactly onto the endpoints
  assert.equal(frac(0), 1, "present sits at frac 1");
  assert.equal(frac(DEEP_MAX), 0, "oldest allowed event sits at frac 0");
  // civilization view: same contract within its own window
  assert.equal(frac(0, CIVIL_MAX), 1, "present at frac 1 in civilization view");
  assert.equal(frac(CIVIL_MAX, CIVIL_MAX), 0, "oldest civilization event at frac 0");
  // one unit past either boundary is rejected, never wrapped or clamped
  assert.equal(frac(DEEP_MAX + 1), null);
  assert.equal(frac(CIVIL_MAX + 1, CIVIL_MAX), null);
  assert.equal(frac(DEEP_MAX + 1, CIVIL_MAX), null);
});

test("infinite or absurd timestamps are rejected rather than producing NaN positions", () => {
  assert.equal(frac(Infinity), null, "infinite age is beyond any window");
  assert.equal(frac(1e15), null, "1 quadrillion years is beyond the deep window");
  assert.equal(frac(1e300, 1e300), 0, "a huge but finite window still pins frac 0 at its max");
  assert.equal(frac(0, 1e300), 1, "present still sits at frac 1 in a huge window");
  const mid = frac(DEEP_MAX, 1e300);
  assert.ok(Number.isFinite(mid) && mid > 0 && mid < 1, `mid-window frac out of range: ${mid}`);
});

test("zero-width and negative spans are handled without throwing", () => {
  // any real event is beyond a zero-width window
  assert.equal(frac(5, 0), null);
  // degenerate 0/0 in the log ratio yields NaN, not a bogus position
  assert.ok(Number.isNaN(frac(0, 0)), "zero span over zero age is NaN");
  // negative spans: events newer than the (negative) max are rejected,
  // events older than it cannot take log10 of a negative and give NaN
  assert.equal(frac(-1, -5), null, "age -1 is beyond a max of -5");
  assert.ok(Number.isNaN(frac(-10, -5)), "log10 of a negative age is NaN");
  // documented degenerate behavior: a negative age in the default window
  // falls through to log10(0) = -Infinity and returns +Infinity
  assert.equal(frac(-1), Infinity);
});

test("negative ages are clamped to the present in xPosition", () => {
  assert.equal(core.xPosition(-1), 1, "age -1 clamps to the present endpoint");
  assert.equal(core.xPosition(-1000), 1, "deeply negative ages clamp to the present endpoint");
  assert.equal(core.xPosition(0), 1, "present is the far right");
  assert.equal(core.xPosition(DEEP_MAX), 0, "oldest allowed event is the far left");
});

test("extreme scale values stay finite and never wrap around", () => {
  // far past the window: xPosition extrapolates slightly below zero
  const beyond = core.xPosition(DEEP_MAX + 1);
  assert.ok(beyond < 0 && beyond > -1e-9, `beyond-window position wrapped: ${beyond}`);
  // absurdly large but finite ages produce a finite (negative) position
  const huge = core.xPosition(1e300);
  assert.ok(Number.isFinite(huge) && huge < 0, `huge age produced non-finite position: ${huge}`);
  // a two-point window (0..1 year) still resolves both endpoints
  assert.equal(frac(1, 1), 0, "max of a tiny window sits at frac 0");
  assert.equal(frac(0, 1), 1, "present in a tiny window sits at frac 1");
});

test("NaN and infinite inputs yield NaN instead of bogus positions", () => {
  assert.ok(Number.isNaN(frac(NaN)), "NaN age in the default window is NaN");
  assert.ok(Number.isNaN(frac(NaN, CIVIL_MAX)), "NaN age in the civilization window is NaN");
  assert.ok(Number.isNaN(frac(5, NaN)), "NaN window max is NaN");
  assert.ok(Number.isNaN(frac(-Infinity)), "log10 of -Infinity age is NaN");
  assert.ok(Number.isNaN(core.xPosition(NaN)), "NaN age through xPosition is NaN");
  assert.equal(core.xPosition(Infinity), -Infinity, "infinite age extrapolates off the left edge");
});
