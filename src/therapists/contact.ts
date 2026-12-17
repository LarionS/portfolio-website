import "./contact.css";

const hebrew = document.documentElement.lang === "he";
const copy = hebrew ? {
  title: {
    stillmere: "יש לך שאלה על האתר?",
    "between-us": "נדבר על האתר?",
    fieldline: "מה תרצו לדעת על האתר?",
  },
  eyebrow: "יצירת קשר עם Playframe",
  intro: "ההודעה תגיע ללריון מ־Playframe, שבנה את האתר. אפשר לשאול על העיצוב או להשאיר כתובת מייל כדי שלריון יוכל לחזור אליכם.",
  privacy: "ההודעה לא מגיעה למטפלים ואי אפשר לקבוע כאן פגישה. בבקשה אל תכללו מידע רפואי או פרטים על טיפול.",
  name: "שם פרטי", optional: "לא חובה", email: "מייל למענה", question: "שאלה על האתר",
  submit: "שליחה ללריון", sending: "ההודעה נשלחת…",
  sent: "תודה, ההודעה נשלחה ללריון ב־Playframe.",
  more: "לשלוח הודעה נוספת",
  invalid: "נא למלא כתובת מייל תקינה כדי שלריון יוכל לחזור אליכם.",
  retry: "לא הצלחנו לשלוח את ההודעה. הפרטים נשארו כאן ואפשר לנסות שוב.",
  check: "נא לבדוק את הפרטים ולהסיר תווים מיוחדים לפני השליחה.",
  busy: "נשלחו כמה בקשות ברצף. אפשר לנסות שוב בעוד דקה.",
  uncertain: "לא קיבלנו אישור שההודעה נשלחה. הפרטים נשארו כאן. אפשר להמתין רגע ולנסות שוב.",
  canonical: "לכתיבה ללריון באתר Playframe",
} : {
  title: {
    stillmere: "A question about this website?",
    "between-us": "Let’s talk about the website.",
    fieldline: "What would you like to know about this site?",
  },
  eyebrow: "Contact Playframe",
  intro: "Your note goes to Larion at Playframe, who built this website. Ask about the design or simply leave your email so Larion can get back to you.",
  privacy: "This form doesn’t reach a therapist or book an appointment. Please leave out health and personal care details.",
  name: "First name", optional: "optional", email: "Email for a reply", question: "Question about the website",
  submit: "Send to Larion", sending: "Sending…",
  sent: "Thank you. Your note was sent to Larion at Playframe.",
  more: "Send another note",
  invalid: "Enter a valid email address so Larion can reply.",
  retry: "We couldn’t send your note. Your details are still here so you can try again.",
  check: "Please check the details and remove any unusual characters before sending.",
  busy: "Too many requests at once. Please try again in a minute.",
  uncertain: "We couldn’t confirm whether your note was sent. Your details are still here. Wait a moment before trying again.",
  canonical: "Write to Larion on Playframe’s website",
};

export function contact(section: HTMLElement | null) {
  if (!section || section.querySelector("form")) return;
  const site = section.dataset.practice as keyof typeof copy.title;
  const page = location.pathname.replace(/index\.html$/, "").replace(/\/?$/, "/");
  const canonical = "https://playframe.studio";
  // Keep preview and legacy hostnames out of the live submission path.
  if (location.origin !== canonical && !["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)) {
    const link = document.createElement("a");
    link.href = canonical + page + "#contact";
    link.textContent = copy.canonical;
    link.id = "contact-title";
    section.replaceChildren(link);
    return;
  }

  // Only local copy is interpolated. Visitor text stays in controls until the POST.
  section.innerHTML = `
    <div class="note-lead">
      <p class="note-kicker">${copy.eyebrow}</p>
      <h2 id="contact-title">${copy.title[site]}</h2>
      <p id="note-recipient">${copy.intro}</p>
    </div>
    <form method="post" action="/therapists/contact" aria-labelledby="contact-title"
          aria-describedby="note-recipient note-privacy" novalidate>
      <div class="note-fields">
        <div class="note-row">
          <label>${copy.name} <span>(${copy.optional})</span>
            <input type="text" name="name" maxlength="60" autocomplete="given-name" dir="auto">
          </label>
          <label>${copy.email}
            <input type="email" name="email" maxlength="254" autocomplete="email" required dir="ltr" autocapitalize="none" spellcheck="false">
            <span id="note-invalid" role="alert"></span>
          </label>
        </div>
        <label>${copy.question} <span>(${copy.optional})</span>
          <textarea name="question" rows="3" maxlength="500" dir="auto" aria-describedby="note-privacy"></textarea>
        </label>
        <input name="website" type="text" hidden tabindex="-1" aria-hidden="true" autocomplete="off">
        <p id="note-privacy">${copy.privacy}</p>
        <button type="submit">${copy.submit}</button>
      </div>
      <p class="note-feedback" id="note-feedback" role="status" aria-live="polite" tabindex="-1"></p>
      <button class="note-reset" type="button" hidden>${copy.more}</button>
    </form>`;

  const form = section.querySelector("form")!;
  const email = form.querySelector<HTMLInputElement>('[name="email"]')!;
  const submit = form.querySelector<HTMLButtonElement>('[type="submit"]')!;
  const again = form.querySelector<HTMLButtonElement>(".note-reset")!;
  const fields = form.querySelector<HTMLElement>(".note-fields")!;
  const feedback = form.querySelector<HTMLElement>(".note-feedback")!;
  const emailError = form.querySelector<HTMLElement>("#note-invalid")!;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const status = (text: string, error = false) => {
    feedback.textContent = text;
    feedback.classList.toggle("note-error", error);
  };
  const invalid = () => {
    email.setAttribute("aria-invalid", "true");
    email.setAttribute("aria-describedby", "note-invalid");
    status("");
    emailError.textContent = copy.invalid;
    email.focus();
  };
  email.addEventListener("input", () => {
    if (email.hasAttribute("aria-invalid")) {
      email.removeAttribute("aria-invalid");
      email.removeAttribute("aria-describedby");
      emailError.textContent = "";
    }
  });
  again.addEventListener("click", () => {
    fields.hidden = false;
    again.hidden = true;
    status("");
    email.focus();
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (submit.disabled || fields.hidden) return;
    email.value = email.value.trim();
    if (!email.validity.valid || !/@[^@]+\.[^@]+$/.test(email.value)) return invalid();
    const payload = { ...Object.fromEntries(new FormData(form)), page };
    const inputs = form.querySelectorAll("input, textarea");
    inputs.forEach(field => field.setAttribute("readonly", ""));
    submit.disabled = true;
    submit.textContent = copy.sending;
    form.setAttribute("aria-busy", "true");
    status("");
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(form.action, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload), credentials: "omit", redirect: "error",
        referrerPolicy: "origin", signal: controller.signal,
      });
      if (response.status === 202 && (await response.json()).accepted === true) {
        if (!reduced.matches && fields.animate) {
          const collapse = fields.animate([
            { height: fields.offsetHeight + "px", overflow: "hidden", opacity: 1 },
            { height: "0px", overflow: "hidden", opacity: 0 },
          ], { duration: 320, easing: "cubic-bezier(.45,0,.15,1)" });
          await collapse.finished.catch(() => {});
        }
        form.reset();
        fields.hidden = true;
        again.hidden = false;
        status(copy.sent);
      } else {
        status(response.status === 429 ? copy.busy : response.status === 400 ? copy.check : copy.retry, true);
      }
    } catch {
      status(copy.uncertain, true);
    } finally {
      clearTimeout(timeout);
      inputs.forEach(field => field.removeAttribute("readonly"));
      form.removeAttribute("aria-busy");
      submit.disabled = false;
      submit.textContent = copy.submit;
      // A visitor who moved on while waiting keeps their place.
      if (document.activeElement === document.body || form.contains(document.activeElement)) {
        feedback.focus({ preventScroll: true });
        feedback.scrollIntoView({ block: "nearest", behavior: reduced.matches ? "instant" : "smooth" });
      }
    }
  });
}

contact(document.querySelector<HTMLElement>("#contact[data-practice]"));
