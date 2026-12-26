const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const core = require("../../timeline-core.js");

/* Locale-proof digit check: toLocaleString renders separators and decimal
   points differently per runtime locale, but the digit sequence is stable. */
function digitsOf(str) {
  return String(str).replace(/[^0-9]/g, "");
}

/* Load formatGap from timeline.js without a browser (same offline
   source-extraction pattern as timeline-page-edge.test.js). */
const TIMELINE = fs.readFileSync(path.join(__dirname, "..", "..", "timeline.js"), "utf8");
function loadGapFormatter() {
  const start = TIMELINE.indexOf("function formatGap(");
  assert.notEqual(start, -1, "formatGap function exists");
  const end = TIMELINE.indexOf("\n}\n", start);
  assert.notEqual(end, -1, "formatGap function ends");
  const context = vm.createContext({});
  vm.runInContext(TIMELINE.slice(start, end + 2), context);
  return context.formatGap;
}

test("formatTime uses the thousand-year unit at its lower boundary", () => {
  assert.equal(core.formatTime(1_000), "1 thousand years ago");
});

test("empty input falls back to the present-day wording", () => {
  assert.equal(core.formatTime(""), "0 years ago");
  assert.equal(core.formatShort(""), "0 ya");
});

test("invalid input never crashes the formatters", () => {
  assert.equal(typeof core.formatTime(NaN), "string");
  assert.equal(typeof core.formatShort(NaN), "string");
  assert.equal(core.formatTime(-5), "-5 years ago");
  assert.equal(core.formatShort(-5), "-5 ya");
});

test("formatTime switches units exactly at the million- and billion-year boundaries", () => {
  assert.ok(core.formatTime(999_999).includes("thousand years ago"));
  assert.equal(core.formatTime(1_000_000), "1 million years ago");
  assert.equal(core.formatTime(1_000_000_000), "1 billion years ago");
  assert.ok(core.formatTime(999_999_999).includes("million years ago"));
});

test("formatShort switches units exactly at the million- and billion-year boundaries", () => {
  assert.equal(core.formatShort(999_999), "1000 kya");
  assert.equal(core.formatShort(1_000_000), "1 Mya");
  assert.equal(core.formatShort(999_999_999), "1000 Mya");
  assert.equal(core.formatShort(1_000_000_000), "1 Bya");
});

test("sub-year ages round to whole years instead of vanishing", () => {
  assert.equal(core.formatTime(0.4), "0 years ago");
  assert.equal(core.formatTime(1.6), "2 years ago");
  assert.equal(core.formatShort(0.4), "0 ya");
  assert.equal(core.formatShort(1.6), "2 ya");
});

/* -------------------------------------------------------------------------
   BCE / CE boundaries (issue #53). On this timeline a calendar year maps to
   yearsAgo = 2026 - year, so year 1 CE ≈ 2025 years ago and the whole BCE
   span (>= 2026 years ago) sits inside the "thousand years ago" bucket.
   ------------------------------------------------------------------------- */
test("ages at the BCE/CE transition stay in the thousand-year bucket", () => {
  assert.ok(core.formatTime(2025).includes("thousand years ago"), "year 1 CE: " + core.formatTime(2025));
  assert.ok(core.formatTime(2026).includes("thousand years ago"), "year 1 BCE: " + core.formatTime(2026));
  assert.ok(core.formatTime(2025) !== "Present");
  assert.ok(core.formatTime(2026) !== "Present");
  assert.equal(core.formatShort(2025), "2.02 kya");
  assert.equal(core.formatShort(2026), "2.03 kya");
});

test("BCE-era ages keep every digit regardless of locale separators", () => {
  assert.equal(digitsOf(core.formatTime(3526)), "3526"); // wheel, ~3500 BCE
  assert.equal(digitsOf(core.formatTime(12026)), "12026"); // ~10000 BCE
  assert.ok(core.formatTime(12026).includes("thousand years ago"));
  assert.ok(core.formatTime(12026) !== core.formatTime(12_026_000_000), "BCE age is not mistaken for cosmic time");
});

test("unit switches happen on the raw value, display rounds independently", () => {
  assert.equal(core.formatTime(999.5), "1000 years ago"); // displays rounded, still "years"
  assert.equal(core.formatTime(1000.4), "1 thousand years ago"); // just past the switch
  assert.equal(core.formatTime(999.4), "999 years ago");
  assert.equal(core.formatShort(999.6), "1000 ya");
  assert.equal(core.formatShort(999.4), "999 ya");
});

/* Zero and negative years (future events live at yearsAgo < 0). */
test("zero and negative zero both mean the present", () => {
  assert.equal(core.formatTime(0), "Present");
  assert.equal(core.formatShort(0), "Present");
  assert.equal(core.formatTime(-0), "Present");
  assert.equal(core.formatShort(-0), "Present");
});

test("negative years (future events) format without crashing", () => {
  assert.equal(core.formatTime(-1), "-1 years ago");
  assert.equal(core.formatTime(-75), "-75 years ago");
  assert.equal(core.formatTime(-999.5), "-999 years ago"); // rounds toward zero
  assert.equal(core.formatShort(-1), "-1 ya");
  assert.equal(core.formatShort(-75), "-75 ya");
});

test("huge negative spans stay in the plain-year bucket (no unit downgrade)", () => {
  assert.equal(core.formatTime(-1200), "-1200 years ago");
  assert.equal(core.formatTime(-1_000_000), "-1000000 years ago");
  assert.equal(core.formatTime(-1_500_000_000), "-1500000000 years ago");
  assert.equal(core.formatShort(-1500), "-1500 ya");
  assert.equal(core.formatShort(-1_500_000), "-1500000 ya");
});

/* Fractional and very large spans. */
test("fractional spans keep their digits across locale number formats", () => {
  assert.equal(digitsOf(core.formatTime(1234.56)), "1235"); // toLocaleString rounds to 3 decimals
  assert.equal(digitsOf(core.formatTime(0.5)), "1");
  assert.equal(core.formatShort(1234567), "1.23 Mya");
});

test("extreme cosmic timescales still format to a non-empty string", () => {
  assert.equal(core.formatShort(4_560_000_000), "4.56 Bya");
  assert.equal(core.formatShort(1e12), "1000 Bya");
  assert.equal(core.formatShort(1e21), "1000000000000 Bya");
  assert.equal(digitsOf(core.formatTime(1e12)), "1000"); // "1,000 billion years ago"
  assert.ok(core.formatTime(1e12).includes("billion years ago"));
  assert.ok(core.formatTime(1e21).includes("billion years ago"));
});

/* Invalid and missing date inputs. */
test("null is treated as the present day", () => {
  assert.equal(core.formatTime(null), "0 years ago");
  assert.equal(core.formatShort(null), "0 ya");
});

test("undefined and NaN degrade to NaN text instead of crashing", () => {
  assert.equal(core.formatTime(undefined), "NaN billion years ago");
  assert.equal(core.formatTime(NaN), "NaN billion years ago");
  assert.equal(core.formatShort(undefined), "NaN ya");
  assert.equal(core.formatShort(NaN), "NaN ya");
  assert.doesNotMatch(core.formatTime(undefined), /undefined/);
  assert.doesNotMatch(core.formatShort(undefined), /undefined/);
});

test("non-numeric strings degrade to NaN text, numeric strings are coerced", () => {
  assert.equal(core.formatTime("abc"), "NaN billion years ago");
  assert.equal(core.formatShort("abc"), "NaN ya");
  assert.equal(core.formatTime("500"), "500 years ago");
  assert.equal(core.formatShort("3000"), "3 kya");
});

test("non-finite extremes format without crashing", () => {
  assert.equal(core.formatTime(-Infinity), "-Infinity years ago");
  assert.equal(core.formatShort(Infinity), "Infinity Bya");
  /* The ∞ glyph itself is locale-specific, so only pin the unit. */
  assert.ok(String(core.formatTime(Infinity)).endsWith("billion years ago"));
});

/* formatGap (timeline.js): human-friendly gaps, e.g. "66 million years". */
test("formatGap covers sub-year, year, and grouped-year spans", () => {
  const formatGap = loadGapFormatter();
  assert.equal(formatGap(0), "1 month"); // sub-month gaps clamp to one month
  assert.equal(formatGap(0.5), "6 months");
  assert.equal(formatGap(1), "1 year");
  assert.equal(formatGap(1.4), "1 year");
  assert.equal(formatGap(2), "2 years");
  assert.equal(formatGap(1500), "1,500 years");
});

test("formatGap is sign-agnostic and covers million/billion spans", () => {
  const formatGap = loadGapFormatter();
  assert.equal(formatGap(-1500), "1,500 years");
  assert.equal(formatGap(66_000_000), "66 million years");
  assert.equal(formatGap(2_500_000), "2.5 million years");
  assert.equal(formatGap(13_800_000_000), "13.8 billion years");
  assert.equal(formatGap(-13_800_000_000), "13.8 billion years");
  assert.equal(formatGap(Infinity), "Infinity billion years");
});

test("formatGap degrades to a string for invalid and missing inputs", () => {
  const formatGap = loadGapFormatter();
  assert.equal(typeof formatGap(NaN), "string");
  assert.equal(formatGap(NaN), "NaN years");
  assert.equal(formatGap(undefined), "NaN years");
  assert.equal(formatGap(null), "1 month"); // null coerces to 0 → months branch
  assert.equal(formatGap("abc"), "NaN years");
  assert.equal(formatGap("2000"), "2,000 years");
});
