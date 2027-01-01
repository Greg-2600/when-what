const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const SCRIPT_DIR = path.resolve(__dirname, "../../scripts");
const SCRIPT = fs.readFileSync(path.join(SCRIPT_DIR, "gen-credits.js"), "utf8");

// Paths hardcoded in scripts/gen-credits.js. The mocked fs below captures
// reads and writes in memory, so nothing on disk (repo or temp) is touched.
const TIMELINE_PATH = "/Users/greg/Documents/Default Project/timeline.js";
const CREDITS_PATH = "/Users/greg/Documents/Default Project/credits.html";

// Build a fake timeline.js around a media table. Trailing app code proves the
// generator stops at the table's closing "};".
function timelineSource(media) {
  return "// build artifacts and app code below the table are ignored\n"
    + "const EVENT_MEDIA = " + JSON.stringify(media, null, 2) + ";\n"
    + 'const LEAKED_APP_CONST = "SHOULD_NOT_APPEAR_IN_CREDITS";\n';
}

function runCredits(source) {
  const logs = [];
  let written = null;
  const mockFs = {
    readFileSync(file, encoding) {
      assert.equal(file, TIMELINE_PATH);
      assert.equal(encoding, "utf8");
      return source;
    },
    writeFileSync(file, content) {
      assert.equal(file, CREDITS_PATH);
      written = content;
    },
  };
  vm.runInNewContext(SCRIPT, {
    console: { log(...args) { logs.push(args); } },
    require(name) {
      if (name === "fs") return mockFs;
      throw new Error(`Unexpected module: ${name}`);
    },
  }, { filename: path.join(SCRIPT_DIR, "gen-credits.js") });
  return { logs, output: written };
}

test("empty EVENT_MEDIA renders an empty table body and logs zero entries", () => {
  const { logs, output } = runCredits(timelineSource({}));

  assert.match(output, /0 events have images\./);
  assert.ok(output.includes("<tbody>\n\n    </tbody>"));
  assert.doesNotMatch(output, /<td>/);
  assert.deepEqual(logs, [["wrote credits.html with", 0, "entries"]]);
});

test("an entry missing caption, url, and file falls back to an em dash and remote source", () => {
  const { logs, output } = runCredits(timelineSource({ "Bare entry": {} }));

  assert.ok(output.includes(`<td>Bare entry</td>
        <td></td>
        <td>—</td>
        <td>Wikimedia Commons (remote)</td>`));
  assert.deepEqual(logs, [["wrote credits.html with", 1, "entries"]]);
});

test("file-only, url-only, and file+url entries render the expected source cell", () => {
  const remote = "https://commons.wikimedia.org/wiki/Special:FilePath/hero.jpg";
  const { output } = runCredits(timelineSource({
    "File only": { file: "img/hero.jpg" },
    "Url only": { url: remote },
    "File and url": { file: "img/hero.jpg", url: remote },
  }));

  assert.ok(output.includes("<td>img/hero.jpg</td>"));
  assert.ok(output.includes(`<td>${remote}</td>`));
  assert.ok(output.includes(`<td>img/hero.jpg (${remote})</td>`));
});

test("more shots tolerate null and empty entries and captions join with middots", () => {
  const { output } = runCredits(timelineSource({
    "Multi shot": {
      caption: "First caption",
      url: "./img/hero.jpg",
      file: "hero.jpg",
      more: [null, {}, { caption: "Second shot", file: "hero-2.jpg" }],
    },
  }));

  assert.ok(output.includes("<td>First caption · Second shot</td>"));
  assert.ok(output.includes("<td>hero.jpg (./img/hero.jpg); —; —; hero-2.jpg</td>"));
  assert.ok(output.includes("<td>Wikimedia Commons (local cache)</td>"));
});

test("titles, captions, and urls escape angle brackets and ampersands", () => {
  const { output } = runCredits(timelineSource({
    "R&D <Labs>": { caption: "a < b & c > d", url: "https://example.org/?q=1&r=2" },
  }));

  assert.ok(output.includes("<td>R&amp;D &lt;Labs&gt;</td>"));
  assert.ok(output.includes("<td>a &lt; b &amp; c &gt; d</td>"));
  assert.ok(output.includes("<td>https://example.org/?q=1&amp;r=2</td>"));
  assert.doesNotMatch(output, /<Labs>/);
});

test("already-escaped entities are escaped again instead of passing through", () => {
  const { output } = runCredits(timelineSource({
    "Entity &lt;tag&gt;": { caption: "5 &lt; 6 &amp; 7" },
  }));

  assert.ok(output.includes("<td>Entity &amp;lt;tag&amp;gt;</td>"));
  assert.ok(output.includes("<td>5 &amp;lt; 6 &amp;amp; 7</td>"));
});

test("code after the media table is never evaluated or leaked into the output", () => {
  const { output } = runCredits(timelineSource({ "Only event": { caption: "c" } }));

  assert.doesNotMatch(output, /SHOULD_NOT_APPEAR_IN_CREDITS/);
  assert.match(output, /1 events have images\./);
});

test("a timeline.js without the media table fails loudly", () => {
  assert.throws(() => runCredits("// no EVENT_MEDIA table here\n"), /EVENT_MEDIA/);
});

// Variant harness for error-path tests: lets each test inject a read or write
// failure. Nothing on disk or network is touched.
function runCreditsWithMocks({ source = "", readError = null, writeError = null } = {}) {
  let written = null;
  const mockFs = {
    readFileSync() {
      if (readError) throw readError;
      return source;
    },
    writeFileSync(file, content) {
      if (writeError) throw writeError;
      written = content;
    },
  };
  vm.runInNewContext(SCRIPT, {
    console: { log() {} },
    require(name) {
      if (name === "fs") return mockFs;
      throw new Error(`Unexpected module: ${name}`);
    },
  }, { filename: path.join(SCRIPT_DIR, "gen-credits.js") });
  return { output: written };
}

test("duplicate titles collapse to the last definition and render once", () => {
  // Hand-built source: JSON cannot express duplicate keys, and the object
  // literal the generator evaluates keeps only the last one.
  const source = "// hand-built duplicate keys\n"
    + "const EVENT_MEDIA = {\n"
    + '  "Dup": { caption: "first" },\n'
    + '  "Dup": { caption: "second" },\n'
    + "};\n";
  const { logs, output } = runCredits(source);

  assert.equal(output.split("<td>Dup</td>").length - 1, 1);
  assert.ok(output.includes("<td>second</td>"));
  assert.doesNotMatch(output, /first/);
  assert.deepEqual(logs, [["wrote credits.html with", 1, "entries"]]);
});

test("a numeric caption is coerced to a string instead of crashing", () => {
  const { output } = runCredits(timelineSource({ "Numeric": { caption: 42 } }));

  assert.ok(output.includes("<td>42</td>"));
});

test("string and number entries inside more render as empty cells", () => {
  const { output } = runCredits(timelineSource({
    "Weird more": { caption: "c", more: ["plain string", 42] },
  }));

  assert.ok(output.includes("<td>c</td>"));
  // Each shot without file or url contributes an em dash to the source cell.
  assert.ok(output.includes("<td>—; —; —</td>"));
});

test("a non-array more field fails loudly", () => {
  assert.throws(
    () => runCredits(timelineSource({ "Bad": { more: "not-an-array" } })),
    /map is not a function/
  );
});

test("rows keep table insertion order and repeated runs are identical", () => {
  const source = timelineSource({
    "Zebra": { caption: "z" },
    "Alpha": { caption: "a" },
    "Mango": { caption: "m" },
  });

  const first = runCredits(source);
  const second = runCredits(source);

  assert.equal(first.output, second.output);
  const iz = first.output.indexOf("<td>Zebra</td>");
  const ia = first.output.indexOf("<td>Alpha</td>");
  const im = first.output.indexOf("<td>Mango</td>");
  assert.ok(iz >= 0 && ia > iz && im > ia);
});

test("an empty timeline.js fails loudly before anything is written", () => {
  assert.throws(() => runCredits(""), /EVENT_MEDIA/);
});

test("an unterminated media table fails instead of emitting partial output", () => {
  assert.throws(
    () => runCredits('// no closing brace here\nconst EVENT_MEDIA = { "A": {\n'),
    /EVENT_MEDIA/
  );
});

test("an unreadable timeline.js propagates the read error", () => {
  const err = Object.assign(new Error("ENOENT: no such file or directory"), { code: "ENOENT" });

  assert.throws(() => runCreditsWithMocks({ readError: err }), /ENOENT/);
});

test("a failed credits.html write propagates the write error", () => {
  const err = Object.assign(new Error("EACCES: permission denied"), { code: "EACCES" });

  assert.throws(
    () => runCreditsWithMocks({ source: timelineSource({ "Any": {} }), writeError: err }),
    /EACCES/
  );
});