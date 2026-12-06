"use strict";

const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const test = require("node:test");
const { runInThisContext } = require("node:vm");

const base = "../search-by-image/";
const source = readFileSync(require.resolve(base + "model.js"), "utf8");
const manifest = require(base + "manifest.json");
const { providers, select, name, previewSource } = runInThisContext(source + "\nSearchModel;");

test("provider actions match the declared browser handoff destinations", () => {
  assert.deepEqual(Object.fromEntries(providers.map(({ id, url, method }) => [id, { url, method }])),
    manifest.falcon.imageHandoff.destinations);
  for (const provider of providers) {
    const url = new URL(provider.url);
    assert.equal(url.protocol, "https:");
    assert.equal(url.username, "");
    assert.equal(url.password, "");
    assert.equal(url.search, "");
  }
});

test("the authorized handoff item stays separate from the library selection", () => {
  const bound = { id: "1", name: "Source Image" };
  assert.deepEqual(select([{ id: "2", ext: "gif" }], bound), { kind: "bound", item: bound });
  assert.equal(select([{ id: "2", isDeleted: true }, { id: "3", isLocked: true }]).kind, "empty");
  assert.equal(select([{ id: "2" }, { id: "3" }]).kind, "multiple");
  assert.equal(select([{ id: "2", ext: "PDF" }]).kind, "unsupported");
  assert.equal(select([{ id: "2", ext: "WEBP" }]).kind, "raster");
  assert.equal(select([{ id: "2", ext: ".JPG" }]).kind, "ready");
});

test("the preview accepts local raster URLs only", () => {
  for (const source of ["https://example.com/image.png", "javascript:alert(1)",
    "data:image/svg+xml;base64,PHN2Zz4=", "data:text/html;base64,PHN2Zz4="]) {
    assert.equal(previewSource(source), "");
  }
  assert.match(previewSource("data:image/png;base64,AAAA"), /^data:/);
  assert.match(previewSource("file:///local/image.png"), /^file:/);
  assert.equal(name({ name: "Cover.PNG", ext: "png" }), "Cover.PNG");
  assert.equal(name({ name: "Cover", ext: "png" }), "Cover.png");
});
