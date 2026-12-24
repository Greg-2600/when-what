const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("http");
const path = require("path");
const { execFileSync } = require("child_process");
const { server, PORT, ROOT } = require("../../scripts/serve.js");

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

test("serve exports its default options without starting a listener", () => {
  assert.equal(server.listening, false);
  assert.equal(ROOT, path.resolve(__dirname, "../.."));

  const defaultPort = execFileSync(process.execPath, [
    "-e",
    "process.env.PORT = ''; process.stdout.write(String(require('./scripts/serve.js').PORT))",
  ], { cwd: ROOT, encoding: "utf8" });
  assert.equal(defaultPort, "8765");
  assert.equal(PORT, parseInt(process.env.PORT || "8765", 10));
});

test("serve handles default, normalized, and missing paths offline", async (t) => {
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  t.after(() => new Promise((resolve, reject) => {
    server.close((err) => err ? reject(err) : resolve());
  }));
  const { port } = server.address();

  await t.test("serves the default document for the root path", async () => {
    const response = await get(port, "/");
    assert.equal(response.status, 200);
    assert.match(response.headers["content-type"], /^text\/html; charset=utf-8$/);
    assert.match(response.body, /<!doctype html>/i);
  });

  await t.test("strips query strings and normalizes paths", async () => {
    const response = await get(port, "/tests/%2e%2e/package.json?download=1");
    assert.equal(response.status, 200);
    assert.equal(response.headers["content-type"], "application/json; charset=utf-8");
    assert.equal(JSON.parse(response.body).name, "cosmic-timeline");
  });

  await t.test("returns 404 for missing files", async () => {
    const response = await get(port, "/missing-file-for-serve-test.txt");
    assert.equal(response.status, 404);
    assert.equal(response.headers["content-type"], "text/plain");
    assert.equal(response.body, "Not found: /missing-file-for-serve-test.txt");
  });
});
