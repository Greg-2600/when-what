// Offline, deterministic edge-case tests for scripts/scan-secrets.js (issue #72).
// Complements scan-secrets.test.js with: multiple patterns on one line, a
// repeated pattern counted once, near-miss fake key shapes that must NOT
// match, less common allowed extensions, files at exactly the size limit,
// binary content (skipped by extension, but scanned when the extension is
// text-like), hidden directories, and the xi-api-key allowlist on the same
// line as the value. Uses only temp directories; no network.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const SCRIPT = path.resolve(__dirname, "../../scripts/scan-secrets.js");
const MAX_BYTES = 2 * 1024 * 1024;

// All fake fixtures that DO match the scanner are assembled from fragments at
// runtime so this test file never contains a literal string the scanner would
// flag in the real repo.
const FAKE_OPENAI = ["sk-", "TESTONLY", "notarealkey", "0000"].join("");
const FAKE_SLACK = ["xoxb-", "TEST-", "notarealtoken", "-0000"].join("");
const FAKE_GHP = ["ghp_", "TESTONLY", "fakefakefake0000"].join("");
const FAKE_GITHUB_PAT = ["github_pat_", "TESTONLY", "fake_0000"].join("");
const FAKE_AWS = ["AKIA", "TESTTESTTEST", "1234"].join("");
const FAKE_GCP = ["AIza", "TESTONLYfake", "fake0123456789abcdef"].join("");
const FAKE_XI = ["xi-api-key", ": TEST-fake-value"].join("");
const FAKE_XI_DOC = "xi-api-key \u2026";

// Builds a throwaway repo in a temp dir containing a copy of the scanner, so
// the scanner's ROOT is the temp dir and the real repo is never touched.
function makeRepo(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "scan-secrets-edge-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, "scripts"), { recursive: true });
  fs.copyFileSync(SCRIPT, path.join(root, "scripts", "scan-secrets.js"));
  return root;
}

function write(root, rel, content) {
  const full = path.join(root, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content);
}

function runScan(root) {
  const result = spawnSync(process.execPath, [path.join(root, "scripts", "scan-secrets.js")], {
    cwd: root,
    encoding: "utf8",
    timeout: 60000,
  });
  assert.ifError(result.error);
  assert.equal(result.signal, null);
  return result;
}

function hitLines(result) {
  return result.stderr.split("\n").filter((line) => line.startsWith("HIT "));
}

test("scan-secrets counts one hit per pattern when a single line holds several secrets", (t) => {
  const root = makeRepo(t);
  write(root, "one-line.md", `Leaked both: ${FAKE_AWS} and ${FAKE_SLACK}\n`);

  const result = runScan(root);

  assert.equal(result.status, 1);
  const lines = hitLines(result);
  assert.equal(lines.length, 2);
  assert.ok(lines.some((line) => line.includes("[AWS access key id] one-line.md:")), result.stderr);
  assert.ok(lines.some((line) => line.includes("[Slack token] one-line.md:")), result.stderr);
  assert.match(result.stderr, /2 possible secret\(s\) found/);
});

test("scan-secrets counts a repeated pattern only once per file", (t) => {
  const root = makeRepo(t);
  write(root, "repeat.md", `${FAKE_GCP}\nsame again ${FAKE_GCP}\n${FAKE_GCP}\n`);

  const result = runScan(root);

  assert.equal(result.status, 1);
  // The scanner uses a non-global match: one hit per pattern, not per occurrence.
  assert.equal(hitLines(result).length, 1);
  assert.match(result.stderr, /1 possible secret\(s\) found/);
});

test("scan-secrets does not flag near-miss fake key shapes", (t) => {
  const root = makeRepo(t);
  // Each line is key-shaped but falls short of (or outside) the real patterns.
  write(
    root,
    "near-misses.txt",
    [
      "short openai: sk-short123",
      "wrong slack vendor: xoxq-TEST",
      "short github token: ghp_short123",
      "short aws id: AKIAshort123",
      "short google key: AIzatooshort",
      "-----BEGIN CERTIFICATE-----",
      "xi-api-key (mentioned without a value)",
      "",
    ].join("\n"),
  );

  const result = runScan(root);

  assert.equal(result.status, 0);
  assert.match(result.stdout, /secret scan clean/);
  assert.equal(result.stderr, "");
});

test("scan-secrets flags secrets in less common allowed extensions", (t) => {
  const root = makeRepo(t);
  write(root, "manifest.webmanifest", `${FAKE_OPENAI}\n`);
  write(root, "icon.svg", `${FAKE_GHP}\n`);
  write(root, "notes.txt", `${FAKE_AWS}\n`);
  write(root, "config.yaml", `${FAKE_SLACK}\n`);
  write(root, "config.yml", `${FAKE_GITHUB_PAT}\n`);

  const result = runScan(root);

  assert.equal(result.status, 1);
  assert.equal(hitLines(result).length, 5);
  assert.match(result.stderr, /5 possible secret\(s\) found/);
});

test("scan-secrets accepts empty files with allowed extensions", (t) => {
  const root = makeRepo(t);
  write(root, "empty.txt", "");
  write(root, "empty.json", "");
  write(root, "README.md", "# Notes\n");

  const result = runScan(root);

  assert.equal(result.status, 0);
  // Scanner copy + 2 empty files + README.
  assert.match(result.stdout, /secret scan clean \(4 files checked\)/);
  assert.equal(result.stderr, "");
});

test("scan-secrets skips hidden dot-directories", (t) => {
  const root = makeRepo(t);
  write(root, ".cache/leak.js", `${FAKE_OPENAI}\n`);
  write(root, ".venv/leak.md", `${FAKE_SLACK}\n`);

  const result = runScan(root);

  assert.equal(result.status, 0);
  // Only the scanner copy itself is walked.
  assert.match(result.stdout, /secret scan clean \(1 files checked\)/);
});

test("scan-secrets skips binary by extension but still scans text-like files with stray bytes", (t) => {
  const root = makeRepo(t);
  // Extension is not text-like: never read, never flagged.
  write(
    root,
    "assets/blob.zip",
    Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.from(FAKE_SLACK, "ascii")]),
  );
  // Text-like extension: the ASCII secret survives utf8 decoding between
  // invalid bytes, so it must still be flagged.
  write(
    root,
    "odd.txt",
    Buffer.concat([Buffer.from([0x00, 0xff, 0xfe]), Buffer.from(FAKE_AWS, "ascii"), Buffer.from([0x00])]),
  );

  const result = runScan(root);

  assert.equal(result.status, 1);
  const lines = hitLines(result);
  assert.equal(lines.length, 1);
  assert.ok(lines[0].includes("[AWS access key id] odd.txt:"), result.stderr);
  assert.match(result.stderr, /1 possible secret\(s\) found/);
});

test("scan-secrets scans a file at exactly the size limit", (t) => {
  const root = makeRepo(t);
  // Exactly MAX_BYTES is allowed (the limit is "> MAX_BYTES"), so the key at
  // the end of the file must be found.
  const filler = "a".repeat(MAX_BYTES - FAKE_OPENAI.length);
  write(root, "exact-limit.js", filler + FAKE_OPENAI);

  const result = runScan(root);

  assert.equal(result.status, 1);
  assert.equal(hitLines(result).length, 1);
  assert.match(result.stderr, /1 possible secret\(s\) found/);
});

test("scan-secrets exempts xi-api-key when the doc marker shares the line with the value", (t) => {
  const root = makeRepo(t);
  write(root, "form.html", `<label>${FAKE_XI} — see ${FAKE_XI_DOC}</label>\n`);

  const result = runScan(root);

  assert.equal(result.status, 0);
  assert.match(result.stdout, /secret scan clean/);
});

test("scan-secrets allowlist only spares the xi-api-key pattern, not other secrets in the same file", (t) => {
  const root = makeRepo(t);
  write(root, "docs.md", `${FAKE_XI}\n<!-- placeholder: enter your own -->\nand also ${FAKE_AWS}\n`);

  const result = runScan(root);

  assert.equal(result.status, 1);
  const lines = hitLines(result);
  assert.equal(lines.length, 1);
  assert.ok(lines[0].includes("[AWS access key id] docs.md:"), result.stderr);
});