// Offline, deterministic edge-case tests for scripts/serve.js (issue #68).
// Covers path traversal attempts (which must never escape the project
// root), percent-encoded and double-encoded paths, unknown paths (404),
// MIME type resolution, and query string handling. Uses only an ephemeral
// 127.0.0.1 port; no network access and no changes to production behavior.
const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("http");
const path = require("path");
const { server, ROOT } = require("../../scripts/serve.js");

function get(port, requestPath) {
  return new Promise((resolve, reject) => {
    http.get({ hostname: "127.0.0.1", port, path: requestPath, agent: false }, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (chunk) => { body += chunk; });
      res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, body }));
    }).on("error", reject);
  });
}

// Reads the served file straight from disk so responses can be compared
// against ground truth without duplicating file contents in the test.
function readRepoFile(...segments) {
  return require("fs").readFileSync(path.join(ROOT, ...segments), "utf8");
}

test("serve edge cases for traversal, encoding, 404s, MIME types, and queries", async (t) => {
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  t.after(() => new Promise((resolve, reject) => {
    server.close((err) => err ? reject(err) : resolve());
  }));
  const { port } = server.address();

  // -------------------------------------------------------------------------
  // Path traversal: ".." segments are normalized away (root-anchored) or
  // stripped, so requests can only ever resolve inside ROOT. They must never
  // serve files from outside the project directory.
  // -------------------------------------------------------------------------
  await t.test("traversal via raw '..' segments stays inside the project root", async () => {
    // "/../package.json" normalizes to "/package.json" → ROOT/package.json.
    const response = await get(port, "/../package.json");
    assert.equal(response.status, 200);
    assert.equal(response.headers["content-type"], "application/json; charset=utf-8");
    assert.equal(JSON.parse(response.body).name, "cosmic-timeline");
  });

  await t.test("traversal via encoded '..' segments stays inside the project root", async () => {
    // "%2e%2e" decodes to ".." before normalization, then collapses.
    const response = await get(port, "/%2e%2e/%2e%2e/package.json");
    assert.equal(response.status, 200);
    assert.equal(JSON.parse(response.body).name, "cosmic-timeline");

    // Encoded forward slashes decode to path separators, then normalize.
    const encodedSlashes = await get(port, "/..%2f..%2fpackage.json");
    assert.equal(encodedSlashes.status, 200);
    assert.equal(JSON.parse(encodedSlashes.body).name, "cosmic-timeline");
  });

  await t.test("mid-path '..' segments cannot climb above the server root", async () => {
    const response = await get(port, "/tests/../../package.json");
    assert.equal(response.status, 200);
    assert.equal(JSON.parse(response.body).name, "cosmic-timeline");
  });

  await t.test("traversal toward absolute system paths returns 404, never file contents", async () => {
    const response = await get(port, "/%2e%2e/%2e%2e/etc/passwd");
    assert.equal(response.status, 404);
    assert.equal(response.headers["content-type"], "text/plain");
    // The decoded path appears in the message; the resolved location stays
    // under ROOT ("etc/passwd"), so no system file is ever read.
    assert.equal(response.body, "Not found: /../../etc/passwd");
    assert.ok(!response.body.includes("root:"));
  });

  await t.test("backslash traversal is literal on POSIX and 404s", async () => {
    // On POSIX, backslash is an ordinary filename character, so this never
    // resolves to package.json and cannot escape ROOT.
    const response = await get(port, "/..\\..\\package.json");
    assert.equal(response.status, 404);
    assert.equal(response.body, "Not found: /..\\..\\package.json");
  });

  await t.test("a bare dot path resolves to the root directory and 404s", async () => {
    const response = await get(port, "/.");
    assert.equal(response.status, 404);
    assert.equal(response.body, "Not found: /.");
  });

  // -------------------------------------------------------------------------
  // Encoded paths: single-encoded sequences are decoded exactly once; the
  // result is used as a literal filename afterwards (no double decoding).
  // -------------------------------------------------------------------------
  await t.test("single-encoded characters decode to real filenames", async () => {
    // "%74" decodes to "t" → timeline.html.
    const response = await get(port, "/%74imeline.html");
    assert.equal(response.status, 200);
    assert.match(response.headers["content-type"], /^text\/html; charset=utf-8$/);

    // Mid-filename encoding also decodes.
    const midFile = await get(port, "/timeline.%68tml");
    assert.equal(midFile.status, 200);
    assert.match(midFile.headers["content-type"], /^text\/html; charset=utf-8$/);
  });

  await t.test("double-encoded traversal is treated as a literal filename", async () => {
    // "%252e" decodes once to "%2e", which is not decoded again, so the
    // server looks for a file literally named "%2e%2e" and finds none.
    const response = await get(port, "/%252e%252e/package.json");
    assert.equal(response.status, 404);
    assert.equal(response.body, "Not found: /%2e%2e/package.json");
  });

  await t.test("encoded '?' in the path is not treated as a query separator", async () => {
    // Query splitting happens before decoding, so "%3f" stays part of the
    // filename and the lookup fails.
    const response = await get(port, "/timeline.html%3fx=1");
    assert.equal(response.status, 404);
    assert.equal(response.body, "Not found: /timeline.html?x=1");
  });

  // -------------------------------------------------------------------------
  // Unknown paths: every miss is a plain-text 404 echoing the decoded path.
  // -------------------------------------------------------------------------
  await t.test("unknown paths return a text 404 echoing the decoded path", async () => {
    const response = await get(port, "/no-such-file.svg");
    assert.equal(response.status, 404);
    assert.equal(response.headers["content-type"], "text/plain");
    assert.equal(response.body, "Not found: /no-such-file.svg");
  });

  await t.test("trailing slash on a file appends the default document and 404s", async () => {
    // Paths ending in "/" get "timeline.html" appended, so requesting a
    // file with a trailing slash looks for a nested file that does not exist.
    const response = await get(port, "/timeline.html/");
    assert.equal(response.status, 404);
    assert.equal(response.body, "Not found: /timeline.html/timeline.html");
  });

  // -------------------------------------------------------------------------
  // Content types: extensions map to the documented MIME table; unknown or
  // missing extensions fall back to application/octet-stream.
  // -------------------------------------------------------------------------
  await t.test("serves known extensions with their mapped MIME types", async () => {
    const cases = [
      ["/timeline.html", "text/html; charset=utf-8"],
      ["/scripts/serve.js", "text/javascript; charset=utf-8"],
      ["/package.json", "application/json; charset=utf-8"],
      ["/icon.svg", "image/svg+xml"],
      ["/manifest.webmanifest", "application/manifest+json"],
      ["/robots.txt", "text/plain; charset=utf-8"],
      ["/README.md", "text/markdown; charset=utf-8"],
      ["/img/cosmic-noon.jpg", "image/jpeg"],
    ];
    for (const [requestPath, expectedType] of cases) {
      const response = await get(port, requestPath);
      assert.equal(response.status, 200, `${requestPath} should serve`);
      assert.equal(response.headers["content-type"], expectedType, `${requestPath} content type`);
      assert.equal(response.headers["cache-control"], "no-cache");
    }
  });

  await t.test("falls back to octet-stream for files without a known extension", async () => {
    const response = await get(port, "/LICENSE");
    assert.equal(response.status, 200);
    assert.equal(response.headers["content-type"], "application/octet-stream");
    assert.equal(response.body, readRepoFile("LICENSE"));
  });

  await t.test("served bytes match the on-disk file exactly", async () => {
    const response = await get(port, "/scripts/serve.js");
    assert.equal(response.body, readRepoFile("scripts", "serve.js"));
  });

  // -------------------------------------------------------------------------
  // Query strings: the query is stripped before any path handling and is
  // never part of lookups or 404 messages.
  // -------------------------------------------------------------------------
  await t.test("query strings are stripped before path resolution", async () => {
    const response = await get(port, "/package.json?v=123&x=%2Fetc");
    assert.equal(response.status, 200);
    assert.equal(response.headers["content-type"], "application/json; charset=utf-8");
    assert.equal(JSON.parse(response.body).name, "cosmic-timeline");
  });

  await t.test("root with a query string still serves the default document", async () => {
    const response = await get(port, "/?from=timeline");
    assert.equal(response.status, 200);
    assert.match(response.headers["content-type"], /^text\/html; charset=utf-8$/);
    assert.match(response.body, /<!DOCTYPE html>/i);
  });

  await t.test("encoded traversal in the query never affects the served path", async () => {
    const response = await get(port, "/%2e%2e/package.json?next=/%2e%2e/etc/passwd");
    assert.equal(response.status, 200);
    assert.equal(JSON.parse(response.body).name, "cosmic-timeline");
  });

  await t.test("404 messages exclude the query string", async () => {
    const response = await get(port, "/nope?q=1");
    assert.equal(response.status, 404);
    assert.equal(response.body, "Not found: /nope");
  });
});