const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const SCRIPT = path.resolve(__dirname, "../../scripts/scan-secrets.js");
const MAX_BYTES = 2 * 1024 * 1024;

// All fake fixtures are assembled from fragments at runtime so that this test
// file never contains a literal string that the scanner itself would flag.
const FAKE_OPENAI = ["sk-", "TESTONLY", "notarealkey", "0000"].join("");
const FAKE_OPENAI_PROJ = ["sk-", "proj-", "TESTONLYfakefake0000"].join("");
const FAKE_SLACK = ["xoxb-", "TEST-", "notarealtoken", "-0000"].join("");
const FAKE_GHP = ["ghp_", "TESTONLY", "fakefakefake0000"].join("");
const FAKE_GITHUB_PAT = ["github_pat_", "TESTONLY", "fake_0000"].join("");
const FAKE_AWS = ["AKIA", "TESTTESTTEST", "1234"].join("");
const FAKE_PEM = ["-----BEGIN ", "RSA PRIVATE KEY", "-----"].join("");
const FAKE_GCP = ["AIza", "TESTONLYfake", "fake0123456789abcdef"].join("");
const FAKE_XI = ["xi-api-key", ": TEST-fake-value"].join("");
const FAKE_XI_DOC = "xi-api-key \u2026";

// Builds a throwaway repo in a temp dir containing a copy of the scanner, so
// the scanner's ROOT is the temp dir and the real repo is never touched.
function makeRepo(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "scan-secrets-test-"));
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

const HIT_CASES = [
  ["OpenAI-style API key", FAKE_OPENAI],
  ["OpenAI-style API key", FAKE_OPENAI_PROJ],
  ["Slack token", FAKE_SLACK],
  ["GitHub personal access token", FAKE_GHP],
  ["GitHub fine-grained token", FAKE_GITHUB_PAT],
  ["AWS access key id", FAKE_AWS],
  ["private key block", FAKE_PEM],
  ["Google API key", FAKE_GCP],
  ["ElevenLabs key value (placeholder text is fine elsewhere)", FAKE_XI],
];

for (const [label, secret] of HIT_CASES) {
  test(`scan-secrets flags an ${label} and exits 1`, (t) => {
    const root = makeRepo(t);
    write(root, "leak.md", `# notes\n\n${secret}\n`);

    const result = runScan(root);

    assert.equal(result.status, 1);
    assert.ok(result.stderr.includes(`HIT [${label}] leak.md:`), result.stderr);
    assert.match(result.stderr, /1 possible secret\(s\) found/);
    assert.doesNotMatch(result.stdout, /secret scan clean/);
  });
}

test("scan-secrets counts one hit per matching pattern across files", (t) => {
  const root = makeRepo(t);
  write(root, "a.js", `${FAKE_AWS}\n`);
  write(root, "docs/b.md", `${FAKE_SLACK}\n`);

  const result = runScan(root);

  assert.equal(result.status, 1);
  assert.equal(result.stderr.split("\n").filter((line) => line.startsWith("HIT ")).length, 2);
  assert.match(result.stderr, /2 possible secret\(s\) found/);
});

test("scan-secrets reports clean for harmless files and exits 0", (t) => {
  const root = makeRepo(t);
  write(root, "README.md", "# Notes\n\nNothing interesting here.\n");
  write(root, "app.js", "const answer = 42;\nconsole.log(answer);\n");
  write(root, "data.json", '{"name": "cosmic-timeline"}\n');

  const result = runScan(root);

  // The scanner copy in scripts/ counts as one checked file too.
  assert.equal(result.status, 0);
  assert.match(result.stdout, /secret scan clean \(4 files checked\)/);
  assert.equal(result.stderr, "");
});

test("scan-secrets reports clean for an otherwise empty repo", (t) => {
  const root = makeRepo(t);

  const result = runScan(root);

  assert.equal(result.status, 0);
  assert.match(result.stdout, /secret scan clean \(1 files checked\)/);
});

test("scan-secrets accepts empty files", (t) => {
  const root = makeRepo(t);
  write(root, "empty.md", "");
  write(root, "empty.js", "");
  write(root, "README.md", "# Notes\n");

  const result = runScan(root);

  assert.equal(result.status, 0);
  assert.match(result.stdout, /secret scan clean \(4 files checked\)/);
});

test("scan-secrets skips ignored directories and lock files", (t) => {
  const root = makeRepo(t);
  write(root, "node_modules/pkg/leak.js", `${FAKE_OPENAI}\n`);
  write(root, ".secrets/leak.md", `${FAKE_SLACK}\n`);
  write(root, "img/leak.md", `${FAKE_GHP}\n`);
  write(root, "h4k/leak.md", `${FAKE_AWS}\n`);
  write(root, "package-lock.json", JSON.stringify({ dependencies: { tok: FAKE_PEM } }));

  const result = runScan(root);

  assert.equal(result.status, 0);
  // Only the scanner copy itself is walked; everything else is ignored.
  assert.match(result.stdout, /secret scan clean \(1 files checked\)/);
});

test("scan-secrets spares the documented xi-api-key placeholder", (t) => {
  const root = makeRepo(t);
  // Exempted via the "xi-api-key …" documentation form.
  write(root, "form.html", `<label>${FAKE_XI}\nTip: see ${FAKE_XI_DOC}</label>\n`);
  // Exempted via the word "placeholder".
  write(root, "help.md", `${FAKE_XI}\n<!-- placeholder: enter your own -->\n`);

  const result = runScan(root);

  assert.equal(result.status, 0);
  assert.match(result.stdout, /secret scan clean/);
});

test("scan-secrets flags xi-api-key when the file has no placeholder context", (t) => {
  const root = makeRepo(t);
  write(root, "config.yml", `${FAKE_XI}\n`);

  const result = runScan(root);

  assert.equal(result.status, 1);
  assert.ok(result.stderr.includes("HIT [ElevenLabs key value"), result.stderr);
});

test("scan-secrets skips binary and unknown-extension files", (t) => {
  const root = makeRepo(t);
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    Buffer.from(FAKE_AWS, "ascii"),
  ]);
  write(root, "assets/logo.png", png);
  write(root, "assets/archive.bin", Buffer.from([0x00, 0xff, 0x7f]));

  const result = runScan(root);

  assert.equal(result.status, 0);
  // Walked files are counted even though non-text ones are never read.
  assert.match(result.stdout, /secret scan clean \(3 files checked\)/);
});

test("scan-secrets skips files above the size limit", (t) => {
  const root = makeRepo(t);
  const filler = "a".repeat(MAX_BYTES + 1 - FAKE_GCP.length);
  write(root, "huge.js", filler + FAKE_GCP);

  const result = runScan(root);

  assert.equal(result.status, 0);
  assert.match(result.stdout, /secret scan clean \(2 files checked\)/);
});