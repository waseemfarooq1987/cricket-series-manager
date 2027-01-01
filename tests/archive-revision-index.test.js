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

test("duplicate tournament IDs in the cloud index are rejected", () => {
  const readerStart = code.indexOf("function readArchiveIndex_(ss) {");
  const readerEnd = code.indexOf("\nfunction writeManaged_(ss", readerStart);
  assert.ok(readerStart >= 0 && readerEnd > readerStart, "archive index reader must exist");
  const readerSource = code.slice(readerStart, readerEnd);
  const readArchiveIndex = vm.runInNewContext(parserSource + "\n" + readerSource + "\nreadArchiveIndex_");
  const rows = [
    ["T1", "First", false, new Date(), 0, "Archive_one", 1],
    ["T1", "Duplicate", false, new Date(), 0, "Archive_two", 1]
  ];
  const sheet = { getLastRow: () => 3, getLastColumn: () => 7, getRange: () => ({ getValues: () => rows }) };
  assert.throws(() => readArchiveIndex({ getSheetByName: () => sheet }), /Duplicate tournament ID/);
});

test("all existing remote revisions are validated before archive writes", () => {
  assert.match(code, /Object\.keys\(merged\)\.forEach\(function\(id\)\{if\(merged\[id\]\.revision===null\)/);
});


test("each next revision uses a distinct storage namespace even for identical snapshots", () => {
  const helperStart = code.indexOf("function archiveStoragePrefix_(key, revision, checksum) {");
  const helperEnd = code.indexOf("\\nfunction sha256Hex_", helperStart);
  assert.ok(helperStart >= 0 && helperEnd > helperStart, "storage namespace helper must exist");
  const helper = vm.runInNewContext(code.slice(helperStart, helperEnd) + "\\narchiveStoragePrefix_");
  const oldPrefix = helper("T1", 4, "abcdef1234567890");
  const nextPrefix = helper("T1", 5, "abcdef1234567890");
  assert.notEqual(nextPrefix, oldPrefix);
  assert.equal(oldPrefix, "Archive_T1_r4_abcdef123456_");
  assert.equal(nextPrefix, "Archive_T1_r5_abcdef123456_");
});