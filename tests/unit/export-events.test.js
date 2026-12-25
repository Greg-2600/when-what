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

test("both exporters handle empty, null, undefined, and other non-array inputs", () => {
  const emptyCsv = "slug,title,era,yearsAgo,date,curriculum";
  const invalidInputs = [null, undefined, {}, "not a milestone list", 42];

  assert.equal(core.milestonesToCsv([]), emptyCsv);
  assert.equal(core.milestonesToJson([]), "[]");
  for (const input of invalidInputs) {
    assert.equal(core.milestonesToCsv(input), emptyCsv);
    assert.equal(core.milestonesToJson(input), "[]");
  }
});

test("both exporters handle milestones with missing titles, eras, or curriculum tags", () => {
  const list = [
    { era: "Unmapped era", yearsAgo: 0 },
    { title: "Unmapped milestone", yearsAgo: 10 },
    { title: "No mapped tags", era: "Unmapped era", yearsAgo: 20 },
  ];
  const expected = [
    { slug: "", title: "", era: "Unmapped era", yearsAgo: 0, date: "Present", curriculum: "" },
    { slug: "unmapped-milestone", title: "Unmapped milestone", era: "", yearsAgo: 10, date: "10 years ago", curriculum: "" },
    { slug: "no-mapped-tags", title: "No mapped tags", era: "Unmapped era", yearsAgo: 20, date: "20 years ago", curriculum: "" },
  ];

  assert.deepEqual(JSON.parse(core.milestonesToJson(list)), expected);
  assert.deepEqual(core.milestonesToCsv(list).split("\n"), [
    "slug,title,era,yearsAgo,date,curriculum",
    ",,Unmapped era,0,Present,",
    "unmapped-milestone,Unmapped milestone,,10,10 years ago,",
    "no-mapped-tags,No mapped tags,Unmapped era,20,20 years ago,",
  ]);
});

test("milestonesToCsv quotes CRLF and doubles embedded quotes per RFC 4180", () => {
  const title = 'A "quoted"\r\nmilestone';
  const csv = core.milestonesToCsv([{
    title,
    era: "Test era",
    yearsAgo: 30,
  }]);

  assert.ok(csv.includes('"A ""quoted""\r\nmilestone"'));
  assert.ok(csv.includes('milestone",Test era,30,30 years ago,'));
});
