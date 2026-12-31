const origin = "https://playframe.studio";
const recipient = "larion@playframe.studio";
const sender = "website@forms.playframe.studio";
const titles = { stillmere: "Stillmere Therapy", "between-us": "Between Us", fieldline: "Fieldline Psychology" };
const paths = /^\/therapists\/(stillmere|between-us|fieldline)\/(he\/)?(about\/)?$/;
const studioPaths = /^(?:\/|\/templates\/(?:vr-[a-z-]+-template\/)?|\/guides\/vr-steering-wheel-unreal\/|\/medical\/(?:he\/)?|\/portfolio\/)$/;
const controls = /[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/u;
const emailPattern = /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;

function reply(status) {
  const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };
  if (status === 405) headers.Allow = "POST";
  if (status === 429) headers["Retry-After"] = "60";
  return Response.json({ accepted: status === 202 }, { status, headers });
}

function compose(data, isStudio) {
  if (!data || typeof data !== "object" || Object.keys(data).length !== 5) return;
  const { page, name, email, question, website } = data;
  if (website !== "" || ![page, name, email, question].every(value => typeof value === "string")) return;
  const match = (isStudio ? studioPaths : paths).exec(page);
  if (!match || controls.test(name) || name.length > 60 || question.length > 500 ||
    controls.test(question.replace(/\r?\n/g, "")) || !emailPattern.test(email) ||
    email.length > 254 || email.indexOf("@") > 64) return;
  if (isStudio && (!name.trim() || !question.trim())) return;

  const subject = isStudio
    ? "[Website inquiry] Playframe Studio"
    : "[Website inquiry] " + titles[match[1]] + " · " + (match[2] ? "Hebrew" : "English") + " · " + (match[3] ? "About" : "Home");
  return {
    from: { name: "Playframe website", email: sender },
    to: recipient,
    replyTo: email,
    subject,
    text: [
      "Website inquiry for Larion at Playframe",
      origin + page,
      "",
      (isStudio ? "Name: " : "First name: ") + (name.trim() || "Not supplied"),
      "Reply email (visitor supplied): " + email,
      "",
      question.trim() || "Please contact me about this website.",
    ].join("\n"),
  };
}

export default {
  async fetch(request, env) {
    const isStudio = request.url === origin + "/contact/send";
    if (!isStudio && request.url !== origin + "/therapists/contact") return reply(404);
    if (request.method !== "POST") return reply(405);
    const headers = request.headers;
    if (headers.get("Origin") !== origin || (headers.has("Sec-Fetch-Site") && headers.get("Sec-Fetch-Site") !== "same-origin")) {
      return reply(403);
    }
    if (headers.get("Content-Type") !== "application/json" || headers.has("Content-Encoding")) return reply(415);
    const bytes = Number(headers.get("Content-Length"));
    if (!Number.isSafeInteger(bytes) || bytes < 1 || bytes > 4096) return reply(413);

    let message;
    try {
      message = compose(await request.json(), isStudio);
    } catch {
      return reply(400);
    }
    if (!message) return reply(400);

    // Cloudflare supplies the address. Only the transient edge counters need a visitor key.
    const ip = headers.get("CF-Connecting-IP");
    if (!ip) return reply(403);
    try {
      if (!(await env.VISITOR.limit({ key: ip })).success ||
          !(await env.INBOX.limit({ key: "practice-forms" })).success) return reply(429);

      const result = await env.INQUIRIES.send(message);
      return reply(result?.messageId ? 202 : 503);
    } catch {
      // Never include the message, address, or provider exception in logs or responses.
      return reply(503);
    }
  },
};
