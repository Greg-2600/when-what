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
const SHELL_URLS = ["./timeline.html", "./timeline-core.js", "./timeline.js", "./icon.svg", "./manifest.webmanifest", "./credits.html"];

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

function makeCacheApi(store) {
  const keyOf = (x) => (typeof x === "string" ? x : x.url);
  return {
    open(name) {
      if (!store.has(name)) store.set(name, new Map());
      const entries = store.get(name);
      return Promise.resolve({
        addAll(urls) {
          urls.forEach((u) => entries.set(u, makeResponse("cached:" + u)));
          return Promise.resolve();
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
    delete(name) { return Promise.resolve(store.delete(name)); },
    // CacheStorage.match: first hit across all caches, like the real API.
    match(req) {
      const key = keyOf(req);
      for (const entries of store.values()) {
        if (entries.has(key)) return Promise.resolve(entries.get(key));
      }
      return Promise.resolve(undefined);
    },
  };
}

// Runs sw.js in a sandbox with mocked globals and records its side effects.
function makeEnv(options = {}) {
  const store = new Map();
  Object.entries(options.caches || {}).forEach(([name, entries]) => {
    store.set(name, new Map(Object.entries(entries)));
  });
  const env = {
    store,
    listeners: {},
    fetchCalls: [],
    skipWaiting: 0,
    claim: 0,
  };
  env.self = {
    location: { origin: APP_ORIGIN },
    addEventListener(type, fn) { env.listeners[type] = fn; },
    skipWaiting() { env.skipWaiting += 1; },
    clients: { claim() { env.claim += 1; } },
  };
  env.caches = makeCacheApi(store);
  env.fetch = (req) => {
    env.fetchCalls.push(req);
    return options.fetchImpl ? options.fetchImpl(req) : Promise.resolve(makeResponse("net:" + req.url));
  };
  vm.runInNewContext(SW_SOURCE, {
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

async function fire(env, type, ev) {
  env.listeners[type](ev);
  await Promise.all(ev.waits);
  // let fire-and-forget cache.put chains settle
  await new Promise((resolve) => setTimeout(resolve, 0));
  return ev;
}

function fetchEvent(url, init) {
  return makeEvent(Object.assign({ url, method: "GET", mode: "cors" }, init));
}

// ── cache naming ────────────────────────────────────────────────────────

test("cache names are versioned and shared by both caches", async () => {
  assert.match(VERSION, /^v\d+$/, "VERSION should look like v<N>");
  const env = makeEnv();
  await fire(env, "install", makeEvent());
  await fire(env, "fetch", fetchEvent("https://upload.wikimedia.org/wikipedia/commons/1/11/x.png"));
  const names = [...env.store.keys()];
  assert.ok(names.includes(CORE_CACHE), `core cache missing, have: ${names.join(", ")}`);
  assert.ok(names.includes(RUNTIME_CACHE), `runtime cache missing, have: ${names.join(", ")}`);
  assert.equal(CORE_CACHE.slice("core-".length), RUNTIME_CACHE.slice("images-".length), "both caches must carry the same version");
});

// ── install ─────────────────────────────────────────────────────────────

test("install precaches the app shell and skips waiting", async () => {
  const env = makeEnv();
  await fire(env, "install", makeEvent());
  assert.ok(env.store.has(CORE_CACHE), `core cache ${CORE_CACHE} not created`);
  const shell = env.store.get(CORE_CACHE);
  SHELL_URLS.forEach((u) => assert.ok(shell.has(u), `shell url not precached: ${u}`));
  assert.equal(env.skipWaiting, 1, "skipWaiting should be called exactly once");
});

// ── activate cleanup ────────────────────────────────────────────────────

test("activate prunes stale caches, keeps the current pair, claims clients", async () => {
  const env = makeEnv({
    caches: {
      [CORE_CACHE]: { "./timeline.html": makeResponse("shell") },
      [RUNTIME_CACHE]: { "https://upload.wikimedia.org/x.png": makeResponse("img") },
      "core-v0": {},
      "images-v0": {},
      "legacy-experiments": {},
    },
  });
  await fire(env, "activate", makeEvent());
  assert.deepEqual([...env.store.keys()].sort(), [CORE_CACHE, RUNTIME_CACHE].sort(), "only the current caches should survive");
  assert.equal(env.claim, 1, "clients.claim should be called exactly once");
});

// ── fetch: pass-through rules ───────────────────────────────────────────

test("fetch passes through non-GET and third-party non-Wikimedia requests", async () => {
  const env = makeEnv();
  const post = fetchEvent(APP_ORIGIN + "/timeline.html", { method: "POST", mode: "navigate" });
  await fire(env, "fetch", post);
  assert.equal(post.responded, undefined, "POST must pass through untouched");

  const foreign = fetchEvent("https://cdn.example.com/img.png");
  await fire(env, "fetch", foreign);
  assert.equal(foreign.responded, undefined, "foreign origin must pass through untouched");
  assert.equal(env.fetchCalls.length, 0, "sw must not fetch on behalf of ignored requests");
});

test("wikimedia and wikipedia hosts are intercepted", async () => {
  const env = makeEnv();
  const wiki = fetchEvent("https://en.wikipedia.org/wiki/Big_Bang");
  await fire(env, "fetch", wiki);
  assert.ok(wiki.responded, "wikipedia host should be intercepted");
  const commons = fetchEvent("https://upload.wikimedia.org/wikipedia/commons/a/b/c.png");
  await fire(env, "fetch", commons);
  assert.ok(commons.responded, "wikimedia host should be intercepted");
});

// ── fetch: page navigations ─────────────────────────────────────────────

test("navigation serves the cache hit for repeat visits", async () => {
  const url = APP_ORIGIN + "/timeline.html";
  const hit = makeResponse("cached-shell");
  const env = makeEnv({ caches: { [CORE_CACHE]: { [url]: hit } } });
  const ev = fetchEvent(url, { mode: "navigate" });
  await fire(env, "fetch", ev);
  assert.equal(await ev.responded, hit, "cache hit should win over the network response");
});

test("navigation refreshes the core cache from a successful network response", async () => {
  const url = APP_ORIGIN + "/timeline.html";
  const env = makeEnv();
  const ev = fetchEvent(url, { mode: "navigate" });
  await fire(env, "fetch", ev);
  assert.equal((await ev.responded).body, "net:" + url, "network response should be returned to the page");
  assert.ok(env.store.get(CORE_CACHE).has(url), "fresh navigation should be cached for next time");
});

test("navigation falls back to the cached app shell when the network fails", async () => {
  const env = makeEnv({
    fetchImpl: () => Promise.reject(new Error("offline")),
    caches: { [CORE_CACHE]: { "./timeline.html": makeResponse("offline-shell") } },
  });
  const ev = fetchEvent(APP_ORIGIN + "/deep-link", { mode: "navigate" });
  await fire(env, "fetch", ev);
  assert.equal((await ev.responded).body, "offline-shell", "offline navigation should serve the cached shell");
});

// ── fetch: images ───────────────────────────────────────────────────────

test("image cache hits are served without a network round trip", async () => {
  const url = "https://upload.wikimedia.org/wikipedia/commons/1/11/x.png";
  const hit = makeResponse("cached-img");
  const env = makeEnv({ caches: { [RUNTIME_CACHE]: { [url]: hit } } });
  const ev = fetchEvent(url);
  await fire(env, "fetch", ev);
  assert.equal(await ev.responded, hit, "cache hit should be served as-is");
  assert.equal(env.fetchCalls.length, 0, "cache hit must not trigger fetch");
});

test("fresh wikimedia images are cached in the runtime cache, not the core cache", async () => {
  const url = "https://upload.wikimedia.org/wikipedia/commons/2/2c/y.png";
  const env = makeEnv();
  const ev = fetchEvent(url);
  await fire(env, "fetch", ev);
  assert.equal((await ev.responded).body, "net:" + url);
  assert.ok(env.store.get(RUNTIME_CACHE).has(url), "wikimedia image should land in the runtime cache");
  assert.ok(!env.store.has(CORE_CACHE) || !env.store.get(CORE_CACHE).has(url), "wikimedia image must not go into the core cache");
});

test("fresh same-origin assets are cached in the core cache", async () => {
  const url = APP_ORIGIN + "/img/hubble-deep-field.jpg";
  const env = makeEnv();
  const ev = fetchEvent(url);
  await fire(env, "fetch", ev);
  assert.equal((await ev.responded).body, "net:" + url);
  assert.ok(env.store.get(CORE_CACHE).has(url), "same-origin asset should be cached in core");
  assert.ok(!env.store.has(RUNTIME_CACHE), "same-origin asset must not use the runtime cache");
});

test("non-OK responses are surfaced but never cached", async () => {
  const url = "https://upload.wikimedia.org/wikipedia/commons/4/42/limited.png";
  const env = makeEnv({ fetchImpl: () => Promise.resolve(makeResponse("too-many", { status: 429 })) });
  const ev = fetchEvent(url);
  await fire(env, "fetch", ev);
  assert.equal((await ev.responded).status, 429, "error response should still reach the page");
  const cached = [...env.store.values()].some((m) => m.has(url));
  assert.ok(!cached, "non-OK response must not poison the cache");
});