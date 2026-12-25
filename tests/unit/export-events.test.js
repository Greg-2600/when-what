const test = require("node:test");
const assert = require("node:assert/strict");
const core = require("../../timeline-core.js");

test("milestonesToCsv starts with an RFC 4180 header row", () => {
  const csv = core.milestonesToCsv([]);
  assert.equal(csv, "slug,title,era,yearsAgo,date,curriculum");
});

test("milestonesToCsv writes one row per milestone with the expected columns", () => {
  const list = [
    { title: "The Big Bang", era: "Cosmic origins", yearsAgo: 13_800_000_000 },
    { title: "Moon Landing", era: "Space Age", yearsAgo: 56 },
  ];
  const lines = core.milestonesToCsv(list).split("\n");
  assert.equal(lines.length, 3, "header + one line per event");
  assert.ok(lines[1].startsWith("the-big-bang,The Big Bang,Cosmic origins,13800000000,"));
  assert.ok(lines[1].includes("billion years ago"));
  assert.ok(lines[2].startsWith("moon-landing,Moon Landing,Space Age,56,"));
  assert.ok(lines[2].includes("years ago"));
});

test("milestonesToCsv escapes commas, quotes and newlines per RFC 4180", () => {
  const list = [{
    title: 'Big "Bang", with a\nnewline',
    era: "Cosmic origins",
    yearsAgo: 1000,
  }];
  const csv = core.milestonesToCsv(list);
  const lines = csv.split("\n");
  // The title field spans multiple physical lines but is one CSV record:
  // it must be wrapped in quotes with embedded quotes doubled.
  assert.ok(csv.includes('"Big ""Bang"", with a\nnewline"'), "title field is quoted and escaped");
  // The slug column comes first, so the record starts mid-line; the
  // quoted title still opens right after it.
  const titleLine = lines.find((l) => l.includes('"Big ""Bang"", with a'));
  assert.ok(titleLine, "record line found");
  assert.ok(lines[2].includes('newline",Cosmic origins,1000,'), "fields after the escaped title follow");
});

test("milestonesToJson pretty-prints the same fields as the CSV", () => {
  const list = [
    { title: "The Big Bang", era: "Cosmic origins", yearsAgo: 13_800_000_000 },
    { title: "Moon Landing", era: "Space Age", yearsAgo: 56 },
  ];
  const text = core.milestonesToJson(list);
  assert.ok(text.includes("\n"), "JSON is pretty-printed");
  const parsed = JSON.parse(text);
  assert.equal(parsed.length, 2);
  assert.deepEqual(Object.keys(parsed[0]), ["slug", "title", "era", "yearsAgo", "date", "curriculum"]);
  assert.equal(parsed[0].slug, "the-big-bang");
  assert.equal(parsed[1].yearsAgo, 56);
  // A JSON round trip preserves the data exactly.
  assert.deepEqual(JSON.parse(JSON.stringify(parsed)), parsed);
});

test("both exporters handle an empty list and non-array input", () => {
  assert.equal(core.milestonesToCsv([]), "slug,title,era,yearsAgo,date,curriculum");
  assert.equal(core.milestonesToJson([]), "[]");
  assert.equal(core.milestonesToCsv(null), "slug,title,era,yearsAgo,date,curriculum");
  assert.equal(core.milestonesToJson(undefined), "[]");
});
