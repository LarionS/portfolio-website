import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const production = { skip: !existsSync("dist/index.html") };
const read = (path) => readFileSync(join("dist", path), "utf8");
const sites = ["stillmere", "between-us", "fieldline"];

test("the sixteen unlisted pages have local assets and stay in the requested language", production, () => {
  for (const lang of ["en", "he"]) {
    const suffix = lang === "he" ? "he/" : "";
    const examples = sites.map((site) => `/therapists/${site}/${suffix}`);
    const landing = `/therapists/${suffix}`;
    const roots = [landing, ...examples];
    for (const path of roots.flatMap((root) => [root, root + "about/"])) {
      const html = read(path + "index.html");
      assert.ok(html.includes(`<html lang="${lang}"`), path);
      if (lang === "he") assert.match(html, /dir="rtl"/);
      assert.match(html, /<meta name="robots" content="noindex,/);
      assert.doesNotMatch(html, /analytics-|\/therapy-demos\//i);
      for (const [, url] of html.matchAll(/(?:href|src|srcset)="(\/[^" ,]+)"/g)) {
        assert.ok(existsSync(join("dist", url.split(/[?#]/)[0])), `${path} links to missing ${url}`);
      }
      const about = path.endsWith("about/");
      const base = about ? path.slice(0, -"about/".length) : path;
      if (!about && !path.includes("fieldline/")) assert.ok(html.includes(`href="${path}about/"`));
      if (about) assert.ok(html.includes(`href="${base}"`));
      for (const [, url] of html.matchAll(/href="(\/therapists\/[^"]*)"/g)) {
        assert.equal(url.includes("/he/"), lang === "he", url);
      }
      if (base === landing) {
        assert.doesNotMatch(html, /<form\b|data-practice=|\/therapists\/contact\b/);
        // The public WebPs have stable paths. Keep cached site and social previews in sync.
        const previews = [...html.matchAll(/(\/assets\/therapists\/[\w-]+\.webp)([^"]*)"/g)];
        assert.equal(previews.length, about ? 1 : 7);
        for (const [, file, query] of previews) {
          const hash = createHash("sha256").update(readFileSync(join("dist", file))).digest("hex");
          assert.equal(query, `?v=${hash.slice(0, 10)}`, file);
        }
        const links = new Set([...html.matchAll(/href="(\/therapists\/[^"]+)"/g)].map((match) => match[1]));
        const features = ["#armchair", "#first-visit-guide", "#fees"];
        if (!about) assert.deepEqual(links, new Set([landing + "about/", ...examples.flatMap((url, index) => [url, url + features[index]])]));
        const emails = [...html.matchAll(/href="(mailto:[^"]+)"/g)].map(([, href]) => new URL(href.replaceAll("&amp;", "&")));
        assert.equal(emails.length, 1);
        const [mail] = emails;
        assert.equal(mail.pathname, "alexey@playframe.studio");
        assert.deepEqual([...mail.searchParams.keys()], ["subject", "body"]);
        assert.ok(mail.searchParams.get("subject"));
        const draft = mail.searchParams.get("body");
        assert.match(draft, lang === "he" ? /^שלום לצוות Playframe,/ : /^Hi Playframe team,/);
        // The sales mailbox is a destination only. Keep staff names in the developer profile.
        const page = html.replace(/href="mailto:[^"]+"/g, "");
        assert.doesNotMatch(page + mail.searchParams.get("subject") + draft, /alexey|אלכסיי/i);
        const profile = page.match(/<section [^>]*id="lead-developer"[\s\S]*?<\/section>/)?.[0];
        assert.equal(!!profile, about);
        assert.doesNotMatch(page.replace(profile ?? "", "") + draft, /Larion|Siments|לריון/i);
        if (about) {
          assert.match(page.split(profile)[1], /^\s*<\/main>/);
          assert.match(profile, /Larion Siments/);
          assert.match(profile, lang === "he" ? /מפתח ראשי/ : /Lead Developer/);
          assert.match(profile, /<img [^>]*studio-portrait[^"]*\.png"/);
          assert.match(draft, lang === "he" ? /שאלה שחוזרת אצלי/ : /One question I often hear/);
        } else {
          const text = html.split("<main")[1].split("</main>")[0];
          assert.match(text, lang === "he" ? /הצוות שלנו.*אפליקציות/ : /Our team.*mobile apps/);
          assert.match(text, /href="#workflow"[\s\S]*id="workflow"/);
          assert.match(text, lang === "he" ? /ניהול לקוחות/ : /client relationship management/);
          const services = lang === "he" ? [/אוטומצי/, /בינה מלאכותית/, /CRM/, /אתר/] : [/automat/i, /\bAI\b/, /CRM/, /website/i];
          for (const phrase of services) assert.match(text, phrase);
          assert.match(draft, lang === "he" ? /לפשט[\s\S]*קישור לאתר \(לא חובה\)/ : /make easier[\s\S]*Website link \(optional\)/);
          assert.doesNotMatch(draft, /CRM|\bAI\b|אוטומצי/);
        }
      } else {
        assert.doesNotMatch(html, /href="(?:mailto:|tel:|https?:)|<input(?![^>]*\breadonly\b)/i);
        if (about || !path.includes("fieldline/")) {
          assert.equal(html.match(/href="#contact"/g)?.length, 1);
          assert.equal(html.match(/id="contact"/g)?.length, 1);
          assert.ok(html.includes(`data-practice="${path.split("/")[2]}"`));
        }
      }
      if (path.includes("/stillmere/")) {
        const name = lang === "he" ? "יעל כהן-שילת" : "Yael Cohen-Shilat";
        for (const tag of about ? ["title", "h1"] : ["title", "h1", "footer"]) {
          const text = html.split(`<${tag}`)[1].split(`</${tag}>`)[0].replace(/<br>/g, " ").replace(/<[^>]+>/g, "");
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

test("introductory calls and schedules agree across each pair of pages", production, () => {
  for (const suffix of ["", "he/"]) {
    for (const page of ["", "about/"]) {
      const html = (practice) => read(`therapists/${practice}/${suffix}${page}index.html`);
      const yael = html("stillmere");
      assert.match(yael, /10(?:-minute| minutes| דקות)/);
      assert.match(yael, /50(?:-minute| minutes| דקות)/);
      assert.match(yael, /380/);
      const nadav = html("between-us");
      assert.match(nadav, /20(?:-minute| minutes| דקות)/);
      assert.match(nadav, /60(?:-minute| minutes| דקות)/);
      assert.match(nadav, /420/);
      for (const hour of ["16:00", "20:30", "09:00", "13:00"]) assert.ok(nadav.includes(hour));
    }
    const team = read(`therapists/fieldline/${suffix}about/index.html`);
    assert.match(team, /id="noa"/);
    assert.match(team, /id="amir"/);
    for (const detail of ["15", "45", "09:00", "15:00"]) assert.ok(team.includes(detail));
  }
});
