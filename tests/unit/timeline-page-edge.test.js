const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const TIMELINE = fs.readFileSync(path.join(__dirname, "..", "..", "timeline.js"), "utf8");

function functionSource(name) {
  const start = TIMELINE.indexOf(`function ${name}(`);
  assert.notEqual(start, -1, `${name} function exists`);
  const end = TIMELINE.indexOf("\n}\n", start);
  assert.notEqual(end, -1, `${name} function ends`);
  return TIMELINE.slice(start, end + 2);
}

test("timeline boot tolerates a missing load-warning element", () => {
  const boot = TIMELINE.match(/^\/\* Boot:[\s\S]*?^\}\)\(\);/m);
  assert.ok(boot, "boot block exists");
  assert.doesNotThrow(() => vm.runInNewContext(boot[0], {
    document: { getElementById: () => null },
  }));
});

test("empty milestone data renders no marker elements", () => {
  const start = TIMELINE.indexOf("MILESTONES.forEach((m, i) => {");
  const end = TIMELINE.indexOf("/* Store positions so we can sync connectors */", start);
  assert.notEqual(start, -1, "marker render loop exists");
  assert.notEqual(end, -1, "marker render loop ends");

  let created = 0;
  vm.runInNewContext(TIMELINE.slice(start, end), {
    MILESTONES: [],
    document: { createElement: () => { created += 1; } },
  });
  assert.equal(created, 0);
});

test("zoom UI sync tolerates all optional controls being absent", () => {
  vm.runInNewContext(`let zoom = 1;\n${functionSource("syncZoomUI")}\nsyncZoomUI();`, {
    document: { getElementById: () => null },
  });
});

test("setZoom clamps requests at the minimum and maximum zoom", () => {
  const track = {
    style: { width: "350.00vw" },
    getBoundingClientRect() {
      return { width: Number.parseFloat(this.style.width) };
    },
  };
  const viewportEl = {
    scrollLeft: 500,
    clientWidth: 200,
    scrollWidth: 1_000,
  };
  const context = vm.createContext({
    track,
    viewportEl,
    requestAnimationFrame: () => 1,
    layoutLabels: () => {},
    updateWash: () => {},
    syncZoomUI: () => {},
  });
  vm.runInContext(`let zoom = 1;\nfunction trackWidthVw() { return 350 * zoom; }\n${functionSource("setZoom")}`, context);

  assert.equal(vm.runInContext("setZoom(-Infinity); zoom", context), 0.35);
  assert.equal(track.style.width, "122.50vw");

  assert.equal(vm.runInContext("setZoom(Infinity); zoom", context), 4);
  assert.equal(track.style.width, "1400.00vw");
  assert.equal(viewportEl.scrollLeft, 800);
});
