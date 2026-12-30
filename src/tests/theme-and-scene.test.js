import test from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import { nextTheme, normalizeTheme } from "../utils/theme.js";
import { ROUTE } from "../components/Vice/route.js";
import {
  spriteFragment,
  spriteVertex,
  worldFragment,
} from "../components/Vice/shaders.js";

const read = (path) => fs.readFileSync(new URL(path, import.meta.url), "utf8");

test("Theme: unknown values fall back to dark and the switch goes both ways", () => {
  assert.strictEqual(normalizeTheme(null), "dark");
  assert.strictEqual(normalizeTheme("purple"), "dark");
  assert.strictEqual(nextTheme("dark"), "light");
  assert.strictEqual(nextTheme("light"), "dark");
});

test("Theme: text and accents stay readable in both themes (WCAG AA)", () => {
  // The admin panel adds a few colours of its own.
  const [dark, light] = [0, 1].map((half) =>
    ["../theme.css", "../components/Admin/AdminTheme.css"]
      .map((path) => read(path).split('[data-theme="light"]')[half])
      .join("\n"),
  );
  const luminance = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  for (const [name, css] of Object.entries({ dark, light })) {
    const color = (token) => css.match(new RegExp(`--${token}: (#\\w{6})`))[1];
    for (const [text, back] of [
      ["ink", "bg"],
      ["muted", "bg"],
      ["muted", "surface"],
      ["faint", "surface"],
      ["accent", "bg"],
      ["accent", "surface"],
      ["accent-2", "surface"],
      ["on-accent", "accent"],
      ["ink", "field"],
      ["muted", "field"],
      ["faint", "field"],
      ["danger", "surface"],
      ["ok", "surface"],
      ["on-field", "accent-2"],
      ["on-field", "danger"],
    ]) {
      const [a, b] = [luminance(color(text)), luminance(color(back))];
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      assert.ok(ratio >= 4.5, `${name}: ${text} on ${back} is ${ratio.toFixed(2)}`);
    }
  }
});

test("Scene: every uniform the shaders declare is set", () => {
  const scene = read("../components/Vice/ViceScene.jsx");
  const names = [...(worldFragment + spriteVertex + spriteFragment).matchAll(
    /uniform \w+ (\w+);/g,
  )].map((match) => match[1]);
  assert.ok(names.length > 15);
  names
    .filter((name) => name !== "uTexture") // stays on texture unit 0
    .forEach((name) => assert.match(scene, new RegExp(`uniforms\\.${name}\\b`)));
});

test("Portfolio: every stop on the route has a section and a drive to it", () => {
  const page = read("../components/Portfolio/Portfolio.jsx");
  const ids = ROUTE.map(({ id }) => id);
  assert.strictEqual(ids.length, 5);
  ids.forEach((id) => {
    assert.match(page, new RegExp(`<section\\s+id="${id}"`));
    assert.match(page, new RegExp(`data-drive="${id}"`));
  });
});
