const test = require("node:test");
const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const SCRIPT_DIR = path.resolve(__dirname, "../../scripts");
const SCRIPT = fs.readFileSync(path.join(SCRIPT_DIR, "license-audit.js"), "utf8");

function runAudit(manifest, responses = []) {
  const requests = [];
  let finish;
  const reportWritten = new Promise((resolve) => { finish = resolve; });
  const expectedManifest = path.join(SCRIPT_DIR, "../scripts/image-manifest.json");
  const expectedReport = path.join(SCRIPT_DIR, "../docs/IMAGE-LICENSES.md");
  const mockFs = {
    readFileSync(file, encoding) {
      assert.equal(file, expectedManifest);
      assert.equal(encoding, "utf8");
      return JSON.stringify(manifest);
    },
    writeFileSync(file, report) {
      assert.equal(file, expectedReport);
      finish(report);
    },
  };
  const mockHttps = {
    get(url, options, callback) {
      assert.match(url, /^https:\/\/commons\.wikimedia\.org\/w\/api\.php\?/);
      assert.equal(options.headers["User-Agent"], "cosmic-timeline-license-audit/1.0");
      requests.push(url);
      const response = new EventEmitter();
      callback(response);
      response.emit("data", JSON.stringify(responses[requests.length - 1]));
      response.emit("end");
      return new EventEmitter();
    },
  };

  vm.runInNewContext(SCRIPT, {
    __dirname: SCRIPT_DIR,
    console: { log() {} },
    require(name) {
      if (name === "fs") return mockFs;
      if (name === "https") return mockHttps;
      if (name === "path") return path;
      throw new Error(`Unexpected module: ${name}`);
    },
    setTimeout(callback) {
      Promise.resolve().then(callback);
      return 0;
    },
  }, { filename: path.join(SCRIPT_DIR, "license-audit.js") });

  return { requests, reportWritten };
}

function manifestEntry(title, file) {
  return {
    title,
    filename: file,
    url: `https://commons.wikimedia.org/wiki/Special:FilePath/${file}`,
  };
}

test("license audit writes an empty report for an empty manifest without network requests", async () => {
  const { requests, reportWritten } = runAudit([]);
  const report = await reportWritten;

  assert.equal(requests.length, 0);
  assert.match(report, /Total images: 0\. Flagged \(non CC-BY\/PD\): 0\./);
  assert.match(report, /\| Event \| Local file \| Commons file \| License \| Artist \|/);
  assert.doesNotMatch(report, /## Flagged \(review manually\)/);
});

test("license audit falls back across missing license fields and flags unknown licenses", async () => {
  const manifest = [
    manifestEntry("License fallback", "license-fallback.jpg"),
    manifestEntry("No license metadata", "no-license.jpg"),
    manifestEntry("Restricted license", "restricted.jpg"),
  ];
  const responses = [
    { query: { pages: { "1": { imageinfo: [{ extmetadata: { License: { value: "CC BY 4.0" } } }] } } } },
    { query: { pages: { "2": { imageinfo: [{ extmetadata: { Artist: { value: "Unknown creator" } } }] } } } },
    { query: { pages: { "3": { imageinfo: [{ extmetadata: { LicenseShortName: { value: "All rights reserved" } } }] } } } },
  ];
  const { requests, reportWritten } = runAudit(manifest, responses);
  const report = await reportWritten;

  assert.equal(requests.length, 3);
  assert.match(report, /\| License fallback \| license-fallback\.jpg \| license-fallback\.jpg \| CC BY 4\.0 \|\s{2}\|/);
  assert.match(report, /\| No license metadata \| no-license\.jpg \| no-license\.jpg \| unknown \| Unknown creator \|/);
  assert.match(report, /\| Restricted license \| restricted\.jpg \| restricted\.jpg \| All rights reserved \|\s{2}\|/);
  assert.match(report, /Total images: 3\. Flagged \(non CC-BY\/PD\): 2\./);
  assert.match(report, /- No license metadata \(no-license\.jpg\): unknown/);
  assert.match(report, /- Restricted license \(restricted\.jpg\): All rights reserved/);
});

test("license audit flags SPDX expression and dual licenses while allowing public-domain forms", async () => {
  const manifest = [
    manifestEntry("Hyphenated SPDX", "spdx-hyphenated.jpg"),
    manifestEntry("SPDX dual expression", "spdx-dual.jpg"),
    manifestEntry("Dual with public domain", "dual-pd.jpg"),
    manifestEntry("Spaced CC BY-SA", "cc-by-sa-space.jpg"),
    manifestEntry("PD short form", "pd-short.jpg"),
    manifestEntry("Empty short name falls back", "empty-shortname.jpg"),
  ];
  const responses = [
    { query: { pages: { "1": { imageinfo: [{ extmetadata: { LicenseShortName: { value: "CC-BY-SA-4.0" } } }] } } } },
    { query: { pages: { "2": { imageinfo: [{ extmetadata: { LicenseShortName: { value: "MIT OR Apache-2.0" } } }] } } } },
    { query: { pages: { "3": { imageinfo: [{ extmetadata: { LicenseShortName: { value: "CC-BY-SA 4.0 / Public domain" } } }] } } } },
    { query: { pages: { "4": { imageinfo: [{ extmetadata: { LicenseShortName: { value: "CC BY-SA 4.0" } } }] } } } },
    { query: { pages: { "5": { imageinfo: [{ extmetadata: { LicenseShortName: { value: "PD" } } }] } } } },
    { query: { pages: { "6": { imageinfo: [{ extmetadata: { LicenseShortName: { value: "" }, License: { value: "CC BY 3.0 IGO" } } }] } } } },
  ];
  const { requests, reportWritten } = runAudit(manifest, responses);
  const report = await reportWritten;

  assert.equal(requests.length, 6);
  assert.match(report, /Total images: 6\. Flagged \(non CC-BY\/PD\): 2\./);
  // The filter only matches spaced "cc by", "public domain", or standalone "pd",
  // so hyphenated SPDX ids and strict dual-expression licenses are flagged.
  assert.match(report, /\| Hyphenated SPDX \| spdx-hyphenated\.jpg \| spdx-hyphenated\.jpg \| CC-BY-SA-4\.0 \|\s{2}\|/);
  assert.match(report, /\| SPDX dual expression \| spdx-dual\.jpg \| spdx-dual\.jpg \| MIT OR Apache-2\.0 \|\s{2}\|/);
  // Public-domain wording, spaced CC BY forms, and the PD short form pass.
  assert.match(report, /\| Dual with public domain \| dual-pd\.jpg \| dual-pd\.jpg \| CC-BY-SA 4\.0 \/ Public domain \|\s{2}\|/);
  assert.match(report, /\| Spaced CC BY-SA \| cc-by-sa-space\.jpg \| cc-by-sa-space\.jpg \| CC BY-SA 4\.0 \|\s{2}\|/);
  assert.match(report, /\| PD short form \| pd-short\.jpg \| pd-short\.jpg \| PD \|\s{2}\|/);
  // An empty LicenseShortName value falls back to the License field.
  assert.match(report, /\| Empty short name falls back \| empty-shortname\.jpg \| empty-shortname\.jpg \| CC BY 3\.0 IGO \|\s{2}\|/);
  assert.match(report, /## Flagged \(review manually\)\n- Hyphenated SPDX \(spdx-hyphenated\.jpg\): CC-BY-SA-4\.0\n- SPDX dual expression \(spdx-dual\.jpg\): MIT OR Apache-2\.0\n/);
});

test("license audit preserves manifest order in the table and flagged section", async () => {
  const manifest = [
    manifestEntry("Zebra event", "zebra.jpg"),
    manifestEntry("Alpha event", "alpha.jpg"),
    { title: "Opaque URL", filename: "opaque.png", url: "https://example.com/photos/opaque" },
    manifestEntry("Middle event", "middle.jpg"),
    manifestEntry("Beta event", "beta.jpg"),
  ];
  const responses = [
    { query: { pages: { "1": { imageinfo: [{ extmetadata: { LicenseShortName: { value: "CC BY 4.0" }, Artist: { value: "Zoe Zebra" } } }] } } } },
    { query: { pages: { "2": { imageinfo: [{ extmetadata: { LicenseShortName: { value: "MIT" } } }] } } } },
    { query: { pages: { "3": { imageinfo: [{ extmetadata: { LicenseShortName: { value: "Public domain" } } }] } } } },
    { query: { pages: { "4": { imageinfo: [{ extmetadata: { LicenseShortName: { value: "All rights reserved" } } }] } } } },
  ];
  const { requests, reportWritten } = runAudit(manifest, responses);
  const report = await reportWritten;

  // The opaque URL yields no Commons filename, so only the four parseable entries are requested, in manifest order.
  assert.deepEqual(requests.map((u) => decodeURIComponent(u.match(/titles=File:([^&]+)/)[1])), [
    "zebra.jpg",
    "alpha.jpg",
    "middle.jpg",
    "beta.jpg",
  ]);
  assert.match(report, /Total images: 5\. Flagged \(non CC-BY\/PD\): 3\./);
  // Table rows keep manifest order even though the opaque entry sits between parseable ones.
  const rowOrder = ["Zebra event", "Alpha event", "Opaque URL", "Middle event", "Beta event"]
    .map((title) => report.indexOf(`| ${title} |`));
  assert.ok(rowOrder.every((i) => i >= 0));
  assert.deepEqual(rowOrder, [...rowOrder].sort((a, b) => a - b));
  // An unparseable URL renders a null Commons file and keeps the unknown license.
  assert.match(report, /\| Opaque URL \| opaque\.png \| null \| unknown \|\s{2}\|/);
  // The flagged section lists the three non-CC-BY/PD entries in manifest order.
  assert.match(report, /## Flagged \(review manually\)\n- Alpha event \(alpha\.jpg\): MIT\n- Opaque URL \(opaque\.png\): unknown\n- Beta event \(beta\.jpg\): All rights reserved\n/);
});

test("license audit retries missing page data and recovers or stays unknown", async () => {
  const recovered = runAudit(
    [manifestEntry("Recovered", "recovered.jpg")],
    [{}, { query: { pages: { "1": { imageinfo: [{ extmetadata: { LicenseShortName: { value: "CC BY 4.0" } } }] } } } }]
  );
  const recoveredReport = await recovered.reportWritten;
  assert.equal(recovered.requests.length, 2);
  assert.match(recoveredReport, /\| Recovered \| recovered\.jpg \| recovered\.jpg \| CC BY 4\.0 \|\s{2}\|/);
  assert.match(recoveredReport, /Total images: 1\. Flagged \(non CC-BY\/PD\): 0\./);

  const exhausted = runAudit([manifestEntry("Exhausted", "exhausted.jpg")], [{}, {}, {}]);
  const exhaustedReport = await exhausted.reportWritten;
  assert.equal(exhausted.requests.length, 3);
  assert.match(exhaustedReport, /\| Exhausted \| exhausted\.jpg \| exhausted\.jpg \| unknown \|\s{2}\|/);
  assert.match(exhaustedReport, /Total images: 1\. Flagged \(non CC-BY\/PD\): 1\./);
  assert.match(exhaustedReport, /- Exhausted \(exhausted\.jpg\): unknown/);
});

test("license audit output is deterministic across identical runs", async () => {
  const manifest = [
    manifestEntry("Delta event", "delta.jpg"),
    manifestEntry("Echo event", "echo.jpg"),
  ];
  const responses = [
    { query: { pages: { "1": { imageinfo: [{ extmetadata: { LicenseShortName: { value: "CC-BY-SA 4.0 / Public domain" } } }] } } } },
    { query: { pages: { "2": { imageinfo: [{ extmetadata: { License: { value: "unknown" } } }] } } } },
  ];
  const first = await runAudit(manifest, responses).reportWritten;
  const second = await runAudit(manifest, responses).reportWritten;

  assert.equal(first, second);
  assert.match(first, /Total images: 2\. Flagged \(non CC-BY\/PD\): 1\./);
  assert.match(first, /## Flagged \(review manually\)\n- Echo event \(echo\.jpg\): unknown\n/);
});
