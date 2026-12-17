import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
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
        assert.ok(existsSync(join("dist", url.split(/[?#]/)[0])), `${path} links to missing ${url}`);
      }
      if (path === landing) {
        // The public WebPs have stable paths. Keep cached site and social previews in sync.
        const previews = [...html.matchAll(/(\/assets\/therapists\/[\w-]+\.webp)([^"]*)"/g)];
        assert.equal(previews.length, 7);
        for (const [, file, query] of previews) {
          const hash = createHash("sha256").update(readFileSync(join("dist", file))).digest("hex");
          assert.equal(query, `?v=${hash.slice(0, 10)}`, file);
        }
        const links = new Set([...html.matchAll(/href="(\/therapists\/[^"]+)"/g)].map((match) => match[1]));
        const features = ["#armchair", "#first-visit-guide", "#fees"];
        assert.deepEqual(links, new Set(examples.flatMap((url, index) => [url, url + features[index]])));
        const emails = [...html.matchAll(/href="(mailto:[^"]+)"/g)].map(([, href]) => new URL(href.replaceAll("&amp;", "&")));
        assert.equal(emails.length, 2);
        for (const mail of emails) assert.equal(mail.pathname, "alexey@playframe.studio");
        assert.ok(emails[0].searchParams.get("subject"));
        assert.match(emails[0].searchParams.get("body"), lang === "he" ? /שאלה שחוזרת אצלי/ : /One question I often hear/);
        assert.match(html, />alexey@playframe\.studio<\/a>/);
      } else {
        assert.doesNotMatch(html, /href="(?:mailto:|tel:|https?:)|<input(?![^>]*\breadonly\b)/i);
      }
      if (path.includes("/stillmere/")) {
        const name = lang === "he" ? "יעל כהן-שילת" : "Yael Cohen-Shilat";
        for (const tag of ["title", "h1", "footer"]) {
          const text = html.split(`<${tag}`)[1].split(`</${tag}>`)[0].replace(/<[^>]+>/g, "");
          assert.ok(text.includes(name), `${path} ${tag}`);
        }
        assert.ok(html.split('<meta name="description"')[1].split(">")[0].includes(name));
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
