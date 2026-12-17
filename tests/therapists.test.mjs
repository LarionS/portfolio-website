import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const production = { skip: !existsSync("dist/index.html") };
const read = (path) => readFileSync(join("dist", path), "utf8");
const sites = ["stillmere", "between-us", "fieldline"];

test("the eight unlisted pages have local assets and stay in the requested language", production, () => {
  for (const lang of ["en", "he"]) {
    const suffix = lang === "he" ? "he/" : "";
    const examples = sites.map((site) => `/therapists/${site}/${suffix}`);
    const landing = `/therapists/${suffix}`;
    for (const path of [landing, ...examples]) {
      const html = read(path + "index.html");
      assert.ok(html.includes(`<html lang="${lang}"`), path);
      if (lang === "he") assert.match(html, /dir="rtl"/);
      assert.match(html, /<meta name="robots" content="noindex,/);
      assert.doesNotMatch(html, /<form\b|analytics-|\/therapy-demos\//i);
      for (const [, url] of html.matchAll(/(?:href|src|srcset)="(\/[^" ,]+)"/g)) {
        assert.ok(existsSync(join("dist", url)), `${path} links to missing ${url}`);
      }
      if (path === landing) {
        const links = new Set([...html.matchAll(/href="(\/therapists\/[^"]+)"/g)].map((match) => match[1]));
        assert.deepEqual(links, new Set(examples));
        assert.match(html, /href="mailto:larion@playframe\.studio\?subject=[^"]+&amp;body=[^"]+"/);
      } else {
        assert.doesNotMatch(html, /href="(?:mailto:|tel:|https?:)|<input(?![^>]*\breadonly\b)/i);
      }
    }
  }
});

test("the showcase stays out of public pages and the sitemap, without blocking crawlers", production, () => {
  assert.doesNotMatch(read("sitemap.xml") + read("robots.txt"), /\/therapists/);
  for (const file of readdirSync("dist", { recursive: true })) {
    if (!file.endsWith(".html") || /^therapists[\\/]/.test(file)) continue;
    assert.doesNotMatch(read(file), /\/therapists\//, file);
  }
});
