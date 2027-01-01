const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const html = fs.readFileSync("index.html", "utf8");
const helperLine = html.split("\n").find(line => line.startsWith("function escapeHtml(value)"));
assert.ok(helperLine, "index.html must define the shared HTML escaping helper");
const escapeHtml = vm.runInNewContext(helperLine + "\nescapeHtml");

test("escapes HTML tags and event-handler payloads", () => {
  assert.equal(escapeHtml('<img src=x onerror="alert(1)">'), "&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
});

test("escapes both quote types and ampersands", () => {
  assert.equal(escapeHtml("O'Reilly & \"Team\""), "O&#39;Reilly &amp; &quot;Team&quot;");
});

test("converts nullish and numeric values safely", () => {
  assert.equal(escapeHtml(null), "");
  assert.equal(escapeHtml(42), "42");
});

test("dynamic HTML renderers use the escaping helper", () => {
  const required = [
    "function playerSelect(",
    "function renderRoster(",
    "function battingTable(",
    "function bowlingTable(",
    "function pointsTable(",
    "function leaderTable(",
    "function renderFixtures(",
    "async function loadCloudTournamentList()"
  ];
  for (const marker of required) {
    const start = html.indexOf(marker);
    assert.notEqual(start, -1, "missing renderer: " + marker);
    const line = html.slice(start, html.indexOf("\n", start) < 0 ? html.length : html.indexOf("\n", start));
    assert.match(line, /escapeHtml\(/, marker + " must escape dynamic content");
  }
});

test("cloud and local archive option values are escaped", () => {
  assert.match(html, /escapeHtml\(t\.id\)/);
  assert.match(html, /escapeHtml\(x\.id\)/);
  assert.match(html, /escapeHtml\(t\.name\)/);
});
