import assert from "node:assert/strict";
import { readFileSync, existsSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { createDeck, hubs, lift, materials } from "../src/studio/deck.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (file) => readFileSync(resolve(root, file), "utf8");
const viewer = read("src/studio/viewer.html");
const app = read("index.html") + viewer;
const personal = read("portfolio/index.html") + viewer;
const motion = read("src/studio/interaction.js");
const production = existsSync(resolve(root, "dist/index.html"));

test("the public entry loads the interactive studio and keeps its brand color", () => {
  assert.match(app, /type="module" src="\/src\/studio\/home.js"/);
  assert.match(read("src/studio/home.js"), /import ['"]\.\/home\.css['"]/);
  assert.match(app, /We’re Playframe/);
  for (const path of ["src/studio/home.css", "src/studio/personal.css", "public/mark.svg"]) {
    assert.match(read(path), /#5d76ff/i);
  }
});

test("all in-page navigation, control labels and legacy redirects have real targets", () => {
  for (const page of [app, personal]) {
    const ids = new Set([...page.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]));
    for (const [, id] of page.matchAll(/(?:href="#|aria-controls="|aria-labelledby=")([^"]+)"/g)) {
      for (const target of id.split(" ")) assert.ok(ids.has(target), `Missing target: ${target}`);
    }
  }
  for (const file of ["unreal-vr", "internal-tools", "interactive-prototypes", "founder-mvps"]) {
    const [, id] = read(`public/${file}.html`).match(/content="0; url=\/#([a-z0-9-]+)"/);
    assert.ok(app.includes(`id="${id}"`), `Broken legacy redirect: ${file} → ${id}`);
  }
});

test("studio inquiries use the confirmed address and personal details stay on the unlisted page", () => {
  assert.match(app, /href="mailto:larion@playframe\.studio">larion@playframe\.studio<\/a>/);
  assert.doesNotMatch(app.replaceAll("larion@playframe.studio", ""), /larion|siments|wa\.me|\/portfolio\//i);
  assert.match(personal, /Larion/);
  assert.match(personal, /name="robots" content="noindex,nofollow/);
});

test("all referenced studio images and films exist, including responsive sizes", () => {
  for (const [, value] of (app + personal).matchAll(/(?:src|srcset|poster)="(\/[^"]+)"/g)) {
    for (const entry of value.split(",")) {
      const [path] = entry.trim().slice(1).split(" ");
      assert.ok(
        [path, "public/" + path].some((p) => existsSync(resolve(root, p))),
        `Missing asset: ${path}`,
      );
    }
  }
});

test("native page scrolling, reduced motion and a software renderer remain available", () => {
  assert.doesNotMatch(motion, /from ["'](?:three|@react-three\/[^"']+)["']/);
  for (const line of motion
    .split("\n")
    .filter((line) => /addEventListener\(["'](?:wheel|touchmove)["']/.test(line))) {
    assert.match(line, /passive:\s*true/);
  }
  assert.match(read("src/studio/shared.css"), /prefers-reduced-motion:\s*reduce/);
  assert.match(motion, /IntersectionObserver/);
  assert.match(motion, /setMotion\(!motion\)/);
  assert.match(motion, /visibilitychange/);
  assert.match(motion, /drawDeckFallback/);
});

test("the Steam-inspired deck has two curved tips, a luminous edge and two underbody lenses", () => {
  const { pos, norm, mat, faces } = createDeck();
  assert.equal(pos.length, norm.length);
  assert.equal(pos.length, mat.length * 3);
  assert.ok(pos.every(Number.isFinite) && norm.every(Number.isFinite));
  assert.ok(faces.length > 0 && faces.length % 3 === 0);
  assert.ok(faces.every((i) => Number.isInteger(i) && i >= 0 && i < mat.length));
  assert.equal(lift(0), 0);
  assert.ok(lift(1) > 0 && lift(1) === lift(-1));
  const emissive = materials.map((m, i) => m[4] && i).filter((i) => i !== undefined);
  assert.equal(emissive.length, 2);
  const [edge, lens] = emissive;
  assert.ok(mat.includes(edge));
  assert.equal(hubs.length, 2);
  for (const hub of hubs) {
    assert.ok(mat.some((id, i) => id === lens && pos[3 * i + 1] < 0 && Math.abs(pos[3 * i + 2] - hub) < 0.001));
  }
  const glb = readFileSync(resolve(root, "public/assets/models/hover-the-edge.glb"));
  assert.equal(glb.toString("ascii", 0, 4), "glTF");
  assert.equal(glb.readUInt32LE(4), 2);
  assert.equal(glb.readUInt32LE(8), glb.length);
  const model = JSON.parse(glb.toString("utf8", 20, 20 + glb.readUInt32LE(12)));
  assert.deepEqual(
    model.materials.map((m) => m.name),
    materials.map((m) => m[0]),
  );
  assert.equal(
    model.meshes.reduce((n, m) => n + model.accessors[m.primitives[0].indices].count, 0),
    faces.length,
  );
});

test("lead imagery stays within a compact delivery budget", () => {
  assert.ok(statSync(resolve(root, "assets/studio/flight.webp")).size < 150_000);
  assert.ok(statSync(resolve(root, "assets/studio/flight-1050.webp")).size < 60_000);
});

test(
  "the built pages include the shared viewer, catalog and guide without advertising the personal URL",
  { skip: !production },
  () => {
    const home = read("dist/index.html");
    const catalog = read("dist/templates/index.html");
    assert.match(home, /<dialog id="cinema"/);
    assert.doesNotMatch(home, /@@|<!-- studio-viewer -->/);
    assert.match(read("dist/portfolio/index.html"), /noindex,nofollow/);
    assert.match(read("dist/privacy/index.html"), /Privacy/);
    assert.match(read("dist/guides/vr-steering-wheel-unreal/index.html"), /href="#wheel"/);
    const templates = JSON.parse(read("src/templates.json"));
    assert.equal([...catalog.matchAll(/role="tab" aria-selected=/g)].length, templates.length * 2);
    assert.match(catalog, /Forklift/);
    assert.doesNotMatch(home + catalog + read("dist/sitemap.xml"), /\/portfolio\//);
  },
);
