import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import worker from "../workers/practice-contact/index.js";

const url = "https://playframe.studio/therapists/contact";
const valid = { page: "/therapists/stillmere/", name: "", email: "person+test@example.com", question: "", website: "" };

test("the general feedback form uses one neutral comments label and a short privacy reminder", () => {
  const view = readFileSync("src/therapists/contact.ts", "utf8");
  for (const text of ["Comments", "הערות", "Send", "שליחה", "נא לא לכלול פרטים רפואיים.", "Please leave out medical details."]) {
    assert.ok(view.includes('"' + text + '"'));
  }
  assert.equal(view.match(/\$\{copy\.comments\}/g)?.length, 1);
  assert.doesNotMatch(view, /<h[1-6]\b|note-lead|@playframe|larion|לריון|אלכסיי|alexey|על האתר/i);
  assert.match(view, /<form method="post" action="\/therapists\/contact" aria-labelledby="note-label"/);
});

async function post({ data = valid, headers, body = JSON.stringify(data), method = "POST", target = url, env } = {}) {
  const mail = [];
  const request = new Request(target, {
    method, body: method === "GET" ? undefined : body,
    headers: {
      Origin: "https://playframe.studio", "Sec-Fetch-Site": "same-origin",
      "Content-Type": "application/json", "Content-Length": String(Buffer.byteLength(body)),
      "CF-Connecting-IP": "192.0.2.1", ...headers,
    },
  });
  const allow = { limit: async () => ({ success: true }) };
  const response = await worker.fetch(request, {
    VISITOR: allow, INBOX: allow,
    INQUIRIES: { send: async msg => { mail.push(msg); return { messageId: "accepted" }; } },
    ...env,
  });
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.match(response.headers.get("X-Robots-Tag"), /noindex/);
  assert.deepEqual(await response.json(), { accepted: response.status === 202 });
  if (response.status !== 202) assert.equal(mail.length, 0);
  return { status: response.status, mail };
}

test("the contact route and sender binding are restricted to Playframe", () => {
  const config = JSON.parse(readFileSync("workers/practice-contact/wrangler.jsonc", "utf8"));
  assert.deepEqual(config.routes.map(r => r.pattern), [url, "https://playframe.studio/contact/send"]);
  assert.deepEqual(config.send_email, [{
    name: "INQUIRIES", allowed_destination_addresses: ["larion@playframe.studio"],
    allowed_sender_addresses: ["website@forms.playframe.studio"],
  }]);
  assert.equal(config.observability.enabled, false);
  assert.equal(config.workers_dev, false);
  assert.equal(config.preview_urls, false);
});

test("all twelve practice pages send one plain text inquiry to the owner with a safe Reply-To", async () => {
  for (const site of ["stillmere", "between-us", "fieldline"]) {
    for (const lang of ["he/", ""]) for (const page of ["about/", ""]) {
      const data = { ...valid, page: "/therapists/" + site + "/" + lang + page,
        name: lang ? "אור" : "Ari", question: lang ? "איך פועל המדריך?" : "Can we discuss the design?\nThanks!" };
      const { status, mail } = await post({ data });
      assert.equal(status, 202);
      assert.equal(mail.length, 1);
      assert.deepEqual(Object.keys(mail[0]).sort(), ["from", "replyTo", "subject", "text", "to"]);
      assert.equal(mail[0].from.email, "website@forms.playframe.studio");
      assert.equal(mail[0].to, "larion@playframe.studio");
      assert.equal(mail[0].replyTo, data.email);
      assert.ok(mail[0].subject.includes(lang ? "Hebrew" : "English"));
      assert.ok(mail[0].subject.includes(page ? "About" : "Home"));
      for (const field of ["page", "name", "email", "question"]) assert.ok(mail[0].text.includes(data[field]));
    }
  }
  assert.match((await post()).mail[0].text, /Please contact me about this website/);
});

test("rejects foreign origins, invalid envelopes, extra recipients, injection and oversized submissions", async () => {
  for (const [options, status] of [
    [{ method: "GET" },405], [{ target: url + "?foo=secret" },404], [{ body: "{" },400],
    [{ headers: { Origin: "" } },403], [{ headers: { Origin: "https://example.com" } },403],
    [{ headers: { "Sec-Fetch-Site": "cross-site" } },403], [{ headers: { "CF-Connecting-IP": "" } },403],
    [{ headers: { "Content-Length": "5000" } },413], [{ headers: { "Content-Type": "text/plain" } },415],
    [{ headers: { "Content-Encoding": "gzip" } },415],
  ]) assert.equal((await post(options)).status, status);
  for (const fields of [
    { to: valid.email }, { cc: valid.email }, { website: "spam" }, { page: "/therapists/he/" },
    { page: valid.page + "?details" }, { question: "x".repeat(501) }, { name: "x".repeat(61) },
    { name: "\nBcc: example@example.com" }, { email: "contact@example.com\r\nBcc: someone@example.com" },
    { email: "a@a.org,other@example.com" }, { email: "user@domain" }, { email: "a..b@domain.com" },
    { email: "bad</>@example.com" }, { name: "\u202e" }, { question: 3 }, { question: "\0" },
  ]) assert.equal((await post({ data: { ...valid, ...fields } })).status, 400);
});

test("both edge limits and transport failures stop submission without exposing visitor data", async () => {
  for (const name of ["VISITOR", "INBOX"]) {
    const env = { [name]: { limit: async () => ({ success: false }) } };
    assert.equal((await post({ env })).status, 429);
  }
  for (const send of [async () => ({}), async () => { throw new Error(valid.email); }]) {
    assert.equal((await post({ env: { INQUIRIES: { send } } })).status, 503);
  }
});

test("the studio form emails the owner and rejects an empty message or a practice page", async () => {
  const target = "https://playframe.studio/contact/send";
  const data = { ...valid, page: "/templates/vr-mech-template/", name: "Test Visitor", question: "A studio project question." };
  const { status, mail } = await post({ target, data });
  assert.equal(status, 202);
  assert.equal(mail[0].to, "larion@playframe.studio");
  assert.equal(mail[0].replyTo, data.email);
  assert.equal(mail[0].subject, "[Website inquiry] Playframe Studio");
  assert.ok(mail[0].text.includes(data.question));
  const templates = JSON.parse(readFileSync("src/templates.json", "utf8"));
  for (const page of ["/", "/portfolio/", "/templates/", ...templates.map(item => "/templates/" + item.slug + "/"), "/guides/vr-steering-wheel-unreal/", "/medical/", "/medical/he/"]) {
    assert.equal((await post({ target, data: { ...data, page } })).status, 202);
  }
  for (const changed of [{ page: valid.page }, { page: "/medical/not-a-page/" }, { question: " " }, { name: "" }]) {
    assert.equal((await post({ target, data: { ...data, ...changed } })).status, 400);
  }
  assert.equal((await post({ data })).status, 400);
});
