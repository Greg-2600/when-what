const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const core = require("../../timeline-core.js");

const html = fs.readFileSync(path.join(__dirname, "..", "..", "timeline.html"), "utf8");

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
