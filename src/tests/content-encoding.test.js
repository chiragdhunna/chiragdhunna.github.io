import test from "node:test";
import assert from "node:assert";
import { readFileSync } from "node:fs";
import { fromBase64, toBase64 } from "../components/Admin/base64.js";

test("Encoding: special characters survive repeated CMS loads and saves", () => {
  const original = "ChatGPT\u2011powered \u2014 DALL\u00b7E, r\u00e9sum\u00e9 \u{1F680} \u0939\u093f\u0902\u0926\u0940";
  let text = original;
  for (let i = 0; i < 5; i += 1) text = fromBase64(toBase64(text));
  assert.strictEqual(text, original);
});

test("Encoding: GitHub's line-wrapped base64 is accepted", () => {
  const wrapped = toBase64("a \u2014 b".repeat(20)).replace(/(.{60})/g, "$1\n");
  assert.strictEqual(fromBase64(wrapped), "a \u2014 b".repeat(20));
});

test("Encoding: published data has no garbled text", () => {
  for (const name of ["projects", "certs"]) {
    const url = new URL(`../../public/data/${name}.json`, import.meta.url);
    for (const item of JSON.parse(readFileSync(url, "utf8"))) {
      for (const [key, value] of Object.entries(item)) {
        assert.doesNotMatch(String(value), /[\u0080-\u00ff]{2}|\ufffd/, `${name}: ${item.name} ${key}`);
      }
    }
  }
});
