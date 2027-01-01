const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const code = fs.readFileSync("Code.gs", "utf8");
const start = code.indexOf("function parseArchiveRevision_(value) {");
const end = code.indexOf("\nfunction readArchiveIndex_(ss)", start);
assert.ok(start >= 0 && end > start, "archive revision parser must exist");
const parserSource = code.slice(start, end);
const parseArchiveRevision = vm.runInNewContext(parserSource + "\nparseArchiveRevision_");

test("legacy blank revision cells map to revision zero", () => {
  assert.equal(parseArchiveRevision(undefined), 0);
  assert.equal(parseArchiveRevision(null), 0);
  assert.equal(parseArchiveRevision(""), 0);
  assert.equal(parseArchiveRevision("   "), 0);
});

test("valid non-negative integer revisions are preserved", () => {
  assert.equal(parseArchiveRevision(0), 0);
  assert.equal(parseArchiveRevision("3"), 3);
});

test("invalid, negative and fractional revisions fail closed", () => {
  assert.equal(parseArchiveRevision("bad"), null);
  assert.equal(parseArchiveRevision(-1), null);
  assert.equal(parseArchiveRevision(1.5), null);
});

test("sync path explicitly rejects corrupt remote index revisions", () => {
  assert.match(code, /if \(current === null\) throw new Error\("INVALID_REMOTE_REVISION/);
});
