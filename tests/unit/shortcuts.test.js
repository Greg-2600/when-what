const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const core = require("../../timeline-core.js");

const html = fs.readFileSync(path.join(__dirname, "..", "..", "timeline.html"), "utf8");
const TIMELINE = fs.readFileSync(path.join(__dirname, "..", "..", "timeline.js"), "utf8");

test("KEYBOARD_SHORTCUTS is a non-empty list of well-formed entries", () => {
  assert.ok(Array.isArray(core.KEYBOARD_SHORTCUTS));
  assert.ok(core.KEYBOARD_SHORTCUTS.length > 0);
  for (const shortcut of core.KEYBOARD_SHORTCUTS) {
    assert.equal(typeof shortcut.keys, "string");
    assert.ok(shortcut.keys.trim().length > 0);
    assert.equal(typeof shortcut.description, "string");
    assert.ok(shortcut.description.trim().length > 0);
  }
});

test("keyboard shortcuts dialog and help button markup exist in timeline.html", () => {
  const dialog = html.match(/<div[^>]*id="shortcuts-modal"[^>]*>/);
  assert.ok(dialog, "shortcuts dialog exists");
  assert.match(dialog[0], /role="dialog"/);
  assert.match(dialog[0], /aria-modal="true"/);
  assert.match(html, /<h2[^>]*id="shortcuts-title"[^>]*>/, "dialog has a heading");
  assert.match(html, /<ul[^>]*id="shortcuts-list"[^>]*>/, "dialog has a shortcuts list");
  assert.match(html, /<button[^>]*id="shortcuts-close"[^>]*>/, "dialog has a close button");

  const button = html.match(/<button[^>]*id="shortcuts-help-btn"[^>]*>/);
  assert.ok(button, "keyboard shortcuts help button exists");
  assert.match(button[0], /class="[^"]*\bseg\b/, "button uses the control-bar style");
  assert.match(button[0], /aria-label="[^"]+"/, "button has an accessible label");
});

/* -------------------------------------------------------------
   Key-handling edge cases. timeline.js keeps the shortcut logic
   in the browser script, so (like timeline-page-edge.test.js) we
   extract the handler sources and run them in a vm against stub
   DOM state. Tests only: no production behavior is changed.
   ------------------------------------------------------------- */

function functionSource(name) {
  const start = TIMELINE.indexOf(`function ${name}(`);
  assert.notEqual(start, -1, `${name} function exists`);
  const end = TIMELINE.indexOf("\n}\n", start);
  assert.notEqual(end, -1, `${name} function ends`);
  return TIMELINE.slice(start, end + 2);
}

/* The shortcuts-help listener is anonymous; grab it by its unique
   Escape line and the addEventListener call that wraps it. */
function helpShortcutHandlerSource() {
  const marker = 'if (e.key === "Escape" && !shortcutsModal.hidden) closeShortcuts();';
  const at = TIMELINE.indexOf(marker);
  assert.notEqual(at, -1, "shortcuts help keydown handler exists");
  const start = TIMELINE.lastIndexOf('document.addEventListener("keydown"', at);
  assert.notEqual(start, -1, "handler is registered on keydown");
  const end = TIMELINE.indexOf("\n});", at);
  assert.notEqual(end, -1, "handler is closed");
  return TIMELINE.slice(start, end + 4);
}

function makeKeyEvent(key, opts = {}) {
  const event = {
    key,
    target: opts.target === undefined ? { tagName: "BODY" } : opts.target,
    ctrlKey: Boolean(opts.ctrlKey),
    metaKey: Boolean(opts.metaKey),
    altKey: Boolean(opts.altKey),
    prevented: 0,
  };
  event.preventDefault = function () { event.prevented += 1; };
  return event;
}

/* Run the global zoom-shortcut handler with a stubbed zoom state. */
function runZoomShortcut(key, opts = {}) {
  const zoomCalls = [];
  const event = makeKeyEvent(key, opts);
  const context = {
    event,
    zoomAnchor: () => ({ contentX: 100, viewX: 50 }),
    setZoom(z, contentX, viewX) { zoomCalls.push([z, contentX, viewX]); },
  };
  vm.runInNewContext(`let zoom = 1;\n${functionSource("handleZoomKey")}\nhandleZoomKey(event);`, context);
  return { zoomCalls, prevented: event.prevented };
}

/* Run the shortcuts-help "?" / Escape listener with a stubbed modal. */
function runHelpShortcut(key, opts = {}) {
  const modalHidden = opts.modalHidden === undefined ? true : opts.modalHidden;
  const state = { opened: 0, closed: 0, hidden: modalHidden };
  const event = makeKeyEvent(key, opts);
  let handler = null;
  vm.runInNewContext(helpShortcutHandlerSource(), {
    document: {
      addEventListener(evt, fn) { if (evt === "keydown") handler = fn; },
    },
    shortcutsModal: {
      get hidden() { return state.hidden; },
      set hidden(v) { state.hidden = v; },
    },
    closeShortcuts() { state.closed += 1; state.hidden = true; },
    openShortcuts() { state.opened += 1; state.hidden = false; },
  });
  assert.equal(typeof handler, "function", "keydown handler was registered");
  handler(event);
  return Object.assign({}, state, { prevented: event.prevented });
}

test("zoom shortcut is suppressed while an input, textarea, or select has focus", () => {
  for (const tagName of ["INPUT", "TEXTAREA", "SELECT"]) {
    const result = runZoomShortcut("+", { target: { tagName } });
    assert.deepEqual(result.zoomCalls, [], `${tagName} focus must suppress zoom`);
    assert.equal(result.prevented, 0, `${tagName} focus must not preventDefault`);
  }
});

test("zoom shortcut still fires when the event carries no target element", () => {
  const result = runZoomShortcut("+", { target: null });
  assert.equal(result.zoomCalls.length, 1, "missing target must fall back to the shortcut");
  assert.equal(result.prevented, 1);
});

test("zoom shortcut ignores unknown key codes", () => {
  for (const key of ["a", "Q", "F5", "Tab", "Enter", "Escape", "Shift", ""]) {
    const result = runZoomShortcut(key);
    assert.deepEqual(result.zoomCalls, [], `key ${JSON.stringify(key)} must not zoom`);
    assert.equal(result.prevented, 0, `key ${JSON.stringify(key)} must not preventDefault`);
  }
});

test("zoom shortcut accepts both shift states of the same key (= vs +, _ vs -)", () => {
  const plus = runZoomShortcut("+");
  const equals = runZoomShortcut("=");
  const up = runZoomShortcut("ArrowUp");
  assert.equal(plus.zoomCalls.length, 1);
  assert.ok(plus.zoomCalls[0][0] > 1, "zoom-in must increase zoom");
  assert.deepEqual(equals.zoomCalls, plus.zoomCalls, "= must behave like + (unshifted variant)");
  assert.deepEqual(up.zoomCalls, plus.zoomCalls, "ArrowUp must behave like +");

  const minus = runZoomShortcut("-");
  const underscore = runZoomShortcut("_");
  const down = runZoomShortcut("ArrowDown");
  assert.equal(minus.zoomCalls.length, 1);
  assert.ok(minus.zoomCalls[0][0] < 1, "zoom-out must decrease zoom");
  assert.deepEqual(underscore.zoomCalls, minus.zoomCalls, "_ must behave like - (shifted variant)");
  assert.deepEqual(down.zoomCalls, minus.zoomCalls, "ArrowDown must behave like -");
});

test("zoom shortcut anchors zooming at the selected event position", () => {
  const result = runZoomShortcut("ArrowUp");
  assert.deepEqual(result.zoomCalls, [[1.25, 100, 50]], "setZoom must receive the anchor coords");
});

test("help shortcut opens on a bare ? press", () => {
  const result = runHelpShortcut("?");
  assert.equal(result.opened, 1);
  assert.equal(result.hidden, false);
  assert.equal(result.prevented, 1);
});

test("help shortcut is gated by ctrl, meta, and alt modifiers", () => {
  for (const mod of ["ctrlKey", "metaKey", "altKey"]) {
    const result = runHelpShortcut("?", { [mod]: true });
    assert.equal(result.opened, 0, `${mod} must suppress the ? shortcut`);
    assert.equal(result.prevented, 0, `${mod} must not preventDefault`);
  }
});

test("help shortcut ignores presses while the dialog is already open", () => {
  const result = runHelpShortcut("?", { modalHidden: false });
  assert.equal(result.opened, 0, "? must not re-open an already visible dialog");
  assert.equal(result.prevented, 0);
});

test("help shortcut is suppressed while an input, textarea, or select has focus", () => {
  for (const tagName of ["INPUT", "TEXTAREA", "SELECT"]) {
    const result = runHelpShortcut("?", { target: { tagName } });
    assert.equal(result.opened, 0, `${tagName} focus must suppress ?`);
    assert.equal(result.prevented, 0, `${tagName} focus must not preventDefault`);
  }
});

test("help shortcut matches only the exact ? key, ignoring unknown key codes", () => {
  for (const key of ["/", "#", "q", "Q", "F1", "Tab", "Home", ""]) {
    const result = runHelpShortcut(key);
    assert.equal(result.opened, 0, `key ${JSON.stringify(key)} must not open the dialog`);
    assert.equal(result.prevented, 0, `key ${JSON.stringify(key)} must not preventDefault`);
  }
});

test("Escape closes the help dialog only when it is open", () => {
  const whenOpen = runHelpShortcut("Escape", { modalHidden: false });
  assert.equal(whenOpen.closed, 1, "Escape must close an open dialog");
  assert.equal(whenOpen.hidden, true);

  const whenHidden = runHelpShortcut("Escape");
  assert.equal(whenHidden.closed, 0, "Escape must be a no-op while the dialog is hidden");
});
