// Offline, deterministic edge-case tests for sw.js (issue #70).
// Covers install with a failing precache request, activate cleanup of old
// cache names, fetch handling for non-GET requests, cross-origin requests
// (including lookalike hosts that must NOT be intercepted), the offline
// fallback when both the network and the cache miss, and cache-version
// changes. Everything runs in a vm sandbox with mocked Service Worker
// globals: no network access, no filesystem writes, no real timers.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..", "..");
const SW_SOURCE = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
const VERSION = SW_SOURCE.match(/const VERSION = "([^"]+)"/)[1];
const CORE_CACHE = `core-${VERSION}`;
const RUNTIME_CACHE = `images-${VERSION}`;
const APP_ORIGIN = "https://app.example";

// ── minimal Service Worker / Cache Storage / fetch doubles ─────────────

function makeResponse(body, init = {}) {
  const status = init.status || 200;
  return {
    body,
    status,
    ok: init.ok !== undefined ? init.ok : status < 400,
    type: init.type || "basic",
    clone() { return makeResponse(body, init); },
  };
}

// Runs sw.js in a sandbox with mocked globals and records its side effects.
// options.source lets a test run a mutated copy of the worker (used for the
// cache-version-change cases) without touching the file on disk.
function makeEnv(options = {}) {
  const store = new Map();
  Object.entries(options.caches || {}).forEach(([name, entries]) => {
    store.set(name, new Map(Object.entries(entries)));
  });
  const env = {
    store,
    listeners: {},
    fetchCalls: [],
    deleted: [],
    skipWaiting: 0,
    claim: 0,
  };
  env.self = {
    location: { origin: APP_ORIGIN },
    addEventListener(type, fn) { env.listeners[type] = fn; },
    skipWaiting() { env.skipWaiting += 1; },
    clients: { claim() { env.claim += 1; } },
  };
  env.fetch = (req) => {
    env.fetchCalls.push(req);
    return options.fetchImpl ? options.fetchImpl(req) : Promise.resolve(makeResponse("net:" + req.url));
  };
  const keyOf = (x) => (typeof x === "string" ? x : x.url);
  env.caches = {
    open(name) {
      if (!store.has(name)) store.set(name, new Map());
      const entries = store.get(name);
      return Promise.resolve({
        // Real Cache.addAll fetches every URL and rejects if any fetch fails
        // or returns a non-OK response; mimic that contract.
        addAll(urls) {
          return urls.reduce(
            (chain, u) => chain.then(() => env.fetch(u).then((resp) => {
              if (!resp.ok) throw new Error("failed to fetch '" + u + "'");
              entries.set(u, resp);
            })),
            Promise.resolve()
          );
        },
        put(req, resp) {
          entries.set(keyOf(req), resp);
          return Promise.resolve();
        },
        match(req) {
          return Promise.resolve(entries.get(keyOf(req)));
        },
      });
    },
    keys() { return Promise.resolve([...store.keys()]); },
    delete(name) { env.deleted.push(name); return Promise.resolve(store.delete(name)); },
    match(req) {
      const key = keyOf(req);
      for (const entries of store.values()) {
        if (entries.has(key)) return Promise.resolve(entries.get(key));
      }
      return Promise.resolve(undefined);
    },
  };
  vm.runInNewContext(options.source || SW_SOURCE, {
    self: env.self,
    caches: env.caches,
    fetch: env.fetch,
    URL,
    console,
  });
  return env;
}

function makeEvent(request) {
  const ev = {
    request,
    waits: [],
    responded: undefined,
    waitUntil(p) { ev.waits.push(p); },
    respondWith(p) { ev.responded = p; },
  };
  return ev;
}

function fetchEvent(url, init) {
  return makeEvent(Object.assign({ url, method: "GET", mode: "cors" }, init));
}

// Let fire-and-forget cache.put chains settle (macrotask flush only, no
// real waiting or clocks involved).
function flush() {
  return new Promise((resolve) => { setTimeout(resolve, 0); });
}

// Fire a listener and settle every waitUntil promise without throwing, so
// rejection paths (failed install, etc.) can be asserted on.
async function fireSettled(env, type, ev) {
  env.listeners[type](ev);
  const results = await Promise.allSettled(ev.waits);
  await flush();
  return results;
}

// ── install with a failing precache request ─────────────────────────────

test("install fails the waitUntil promise when a precache request fails", async () => {
  const env = makeEnv({ fetchImpl: () => Promise.reject(new Error("offline")) });
  const results = await fireSettled(env, "install", makeEvent());
  assert.equal(results.length, 1, "install must register exactly one waitUntil");
  assert.equal(results[0].status, "rejected", "a failing precache must reject waitUntil so the browser fails the install");
  assert.match(String(results[0].reason), /offline/);
  assert.equal(env.skipWaiting, 0, "skipWaiting must not be called when precaching failed");
});

test("install rejects the whole precache set when only one request fails", async () => {
  let calls = 0;
  const env = makeEnv({
    fetchImpl: (req) => {
      calls += 1;
      if (calls === 3) return Promise.reject(new Error("502 for " + req.url));
      return Promise.resolve(makeResponse("ok:" + req.url));
    },
  });
  const results = await fireSettled(env, "install", makeEvent());
  assert.equal(results[0].status, "rejected", "one bad precache request fails the whole install");
  assert.equal(env.skipWaiting, 0, "skipWaiting must not be called on partial precache failure");
});

// ── activate cleanup of old cache names ─────────────────────────────────

test("activate deletes every stale cache name and keeps only the current pair", async () => {
  const env = makeEnv({
    caches: {
      [CORE_CACHE]: { "./timeline.html": makeResponse("shell") },
      [RUNTIME_CACHE]: { "https://upload.wikimedia.org/x.png": makeResponse("img") },
      "core-v0": {},
      "images-v0": {},
      "core-v999": {},
      "images-v999": {},
      "unrelated-cache": { "anything": makeResponse("x") },
    },
  });
  const ev = makeEvent();
  await fireSettled(env, "activate", ev);
  assert.deepEqual([...env.store.keys()].sort(), [CORE_CACHE, RUNTIME_CACHE].sort(), "only the current cache pair should survive");
  assert.deepEqual(env.deleted.sort(), ["core-v0", "core-v999", "images-v0", "images-v999", "unrelated-cache"].sort());
  assert.equal(env.claim, 1, "clients.claim must be called exactly once");
});

test("activate with only stale caches leaves an empty cache storage", async () => {
  const env = makeEnv({
    caches: {
      "core-v1": { "./timeline.html": makeResponse("old") },
      "images-v1": {},
    },
  });
  await fireSettled(env, "activate", makeEvent());
  assert.deepEqual([...env.store.keys()], [], "every stale cache should be pruned");
  assert.equal(env.deleted.length, 2);
});

test("activate on an empty cache storage is a no-op that still claims clients", async () => {
  const env = makeEnv();
  await fireSettled(env, "activate", makeEvent());
  assert.deepEqual(env.deleted, [], "nothing to delete");
  assert.equal(env.claim, 1, "claim still runs even with no caches");
});

// ── fetch: non-GET requests pass through untouched ──────────────────────

test("non-GET requests are never intercepted, whatever their mode", async () => {
  const methods = ["POST", "PUT", "PATCH", "DELETE"];
  const modes = ["cors", "navigate", "no-cors"];
  for (const method of methods) {
    for (const mode of modes) {
      const env = makeEnv();
      const ev = fetchEvent(APP_ORIGIN + "/timeline.html", { method, mode });
      await fireSettled(env, "fetch", ev);
      assert.equal(ev.responded, undefined, `${method} (${mode}) must pass through untouched`);
      assert.equal(env.fetchCalls.length, 0, `sw must not fetch on behalf of ${method} (${mode})`);
    }
  }
});

test("non-GET requests to wikimedia hosts are still passed through", async () => {
  const env = makeEnv();
  const ev = fetchEvent("https://upload.wikimedia.org/wikipedia/commons/1/11/x.png", { method: "POST" });
  await fireSettled(env, "fetch", ev);
  assert.equal(ev.responded, undefined, "the method check happens before any origin logic");
  assert.equal(env.fetchCalls.length, 0);
});

// ── fetch: cross-origin requests ────────────────────────────────────────

test("lookalike hosts are not intercepted as wikimedia origins", async () => {
  const lookalikes = [
    "https://wikimedia.org.evil.com/x.png",
    "https://upload.wikimedia.org.evil.com/x.png",
    "https://evilwikimedia.org/x.png",
    "https://notwikipedia.org/x.png",
    "https://evil.wikipedia.org.ru/x.png",
    "https://app.example.evil.com/x.png",
  ];
  for (const url of lookalikes) {
    const env = makeEnv();
    const ev = fetchEvent(url);
    await fireSettled(env, "fetch", ev);
    assert.equal(ev.responded, undefined, `${url} must not be intercepted`);
    assert.equal(env.fetchCalls.length, 0, `sw must not fetch ${url} on the page's behalf`);
  }
});

test("genuine wikimedia subdomains and apex domains are intercepted", async () => {
  const genuine = [
    "https://wikimedia.org/x.png",
    "https://upload.wikimedia.org/x.png",
    "https://commons.wikimedia.org/x.png",
    "https://wikipedia.org/wiki/Main_Page",
    "https://en.wikipedia.org/wiki/Big_Bang",
    "https://www.wikipedia.org/",
  ];
  for (const url of genuine) {
    const env = makeEnv();
    const ev = fetchEvent(url);
    await fireSettled(env, "fetch", ev);
    assert.ok(ev.responded, `${url} should be intercepted`);
  }
});

test("a self-origin request with the default https port is still same-origin", async () => {
  const env = makeEnv();
  const ev = fetchEvent("https://app.example:443/timeline.html");
  await fireSettled(env, "fetch", ev);
  assert.ok(ev.responded, "URL normalizes the default port away, so this is same-origin");
});

// ── offline fallback: network AND cache both miss ───────────────────────

test("offline navigation with no cache at all resolves the response to undefined", async () => {
  const env = makeEnv({ fetchImpl: () => Promise.reject(new Error("offline")) });
  const ev = fetchEvent(APP_ORIGIN + "/timeline.html", { mode: "navigate" });
  await fireSettled(env, "fetch", ev);
  assert.ok(ev.responded, "navigation must always call respondWith");
  assert.equal(await ev.responded, undefined, "with no cache hit and no network there is nothing to serve");
  assert.equal(env.fetchCalls.length, 1, "the offline attempt must still hit the network once");
});

test("offline navigation falls back to the precached shell key even for a deep link", async () => {
  const env = makeEnv({
    fetchImpl: () => Promise.reject(new Error("offline")),
    caches: { [CORE_CACHE]: { "./timeline.html": makeResponse("offline-shell") } },
  });
  const ev = fetchEvent(APP_ORIGIN + "/anything/else", { mode: "navigate" });
  await fireSettled(env, "fetch", ev);
  assert.equal((await ev.responded).body, "offline-shell", "the precached app shell is the final offline fallback");
});

// ── cache version changes ───────────────────────────────────────────────

test("bumping VERSION yields different cache names for both caches", async () => {
  const bumped = SW_SOURCE.replace(/const VERSION = "v(\d+)"/, (_, n) => `const VERSION = "v${Number(n) + 1}"`);
  assert.notEqual(bumped, SW_SOURCE, "the test must actually bump the version");
  const env = makeEnv({ source: bumped });
  await fireSettled(env, "install", makeEvent());
  const names = [...env.store.keys()];
  const newVersion = bumped.match(/const VERSION = "([^"]+)"/)[1];
  assert.ok(names.includes(`core-${newVersion}`), `expected core-${newVersion}, have: ${names.join(", ")}`);
  assert.ok(!names.includes(CORE_CACHE), "the old core cache name must not be created");
  assert.ok(!names.includes(RUNTIME_CACHE), "the old runtime cache name must not be created");
});

test("after a version bump, activate prunes the previous caches", async () => {
  const bumped = SW_SOURCE.replace(/const VERSION = "v(\d+)"/, (_, n) => `const VERSION = "v${Number(n) + 1}"`);
  const env = makeEnv({
    source: bumped,
    caches: {
      [CORE_CACHE]: { "./timeline.html": makeResponse("old-shell") },
      [RUNTIME_CACHE]: { "https://upload.wikimedia.org/old.png": makeResponse("old-img") },
    },
  });
  await fireSettled(env, "install", makeEvent());
  // Warm up the runtime cache so both new-version caches exist before activate.
  await fireSettled(env, "fetch", fetchEvent("https://upload.wikimedia.org/wikipedia/commons/9/9a/w.png"));
  await fireSettled(env, "activate", makeEvent());
  const newVersion = bumped.match(/const VERSION = "([^"]+)"/)[1];
  assert.deepEqual([...env.store.keys()].sort(), [`core-${newVersion}`, `images-${newVersion}`].sort());
  assert.deepEqual(env.deleted.sort(), [CORE_CACHE, RUNTIME_CACHE].sort(), "old-version caches must be deleted on activate");
});

test("after a version bump, runtime images land in the new cache only", async () => {
  const bumped = SW_SOURCE.replace(/const VERSION = "v(\d+)"/, (_, n) => `const VERSION = "v${Number(n) + 1}"`);
  const newVersion = bumped.match(/const VERSION = "([^"]+)"/)[1];
  const env = makeEnv({
    source: bumped,
    caches: { [RUNTIME_CACHE]: { "https://upload.wikimedia.org/stale.png": makeResponse("stale") } },
  });
  const url = "https://upload.wikimedia.org/wikipedia/commons/3/3f/z.png";
  const ev = fetchEvent(url);
  await fireSettled(env, "fetch", ev);
  assert.equal((await ev.responded).body, "net:" + url);
  assert.ok(env.store.get(`images-${newVersion}`).has(url), "fresh image goes into the new runtime cache");
  assert.ok(!env.store.get(RUNTIME_CACHE).has(url), "the old runtime cache must not receive new writes");
});