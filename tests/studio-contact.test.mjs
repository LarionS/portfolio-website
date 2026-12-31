import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(path, "utf8");

test("all studio, portfolio, medical and template contact calls mount the same dialog", () => {
  for (const [page, script] of [
    ["index.html", "src/studio/home.js"],
    ["portfolio/index.html", "src/studio/portfolio.js"],
    ["medical/index.html", "src/medical/medical.js"],
    ["medical/he/index.html", "src/medical/medical.js"],
    ["src/Templates.tsx", "src/templates-main.tsx"],
  ]) {
    assert.match(read(page), /data-studio-contact(?:=""|\s)\s*aria-haspopup="dialog"/);
    assert.match(read(script), /mountStudioContact\(\)/);
  }
  const viewer = read("src/studio/viewer.html");
  assert.match(viewer, /id="discuss"[^>]+data-studio-contact/);
  assert.match(viewer, /id="film-contact"[^>]+data-studio-contact/);
  const view = read("src/studio-contact.ts");
  assert.match(view, /studio-contact-close[^>]+type="button"[^>]+aria-label[^>]*><svg aria-hidden="true"/);
  assert.match(view, /studio-contact-close"\)!\.addEventListener\("click", \(\) => dialog\.close\(\)\)/);
  assert.match(read("src/studio-contact.css"), /\.studio-contact-panel \.studio-contact-close \{[^}]*display: grid;[^}]*place-items: center;/);
});
