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
