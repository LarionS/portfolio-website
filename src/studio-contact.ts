export function mountStudioContact() {
  if (document.getElementById("studio-contact-dialog")) return;

  const strings = document.documentElement.lang === "he" ? {
    "close": "סגירת טופס יצירת קשר",
    "eyebrow": "יצירת קשר",
    "title": "דברו עם Playframe",
    "emailLink": "דוא״ל",
    "name": "השם שלכם",
    "email": "דוא״ל",
    "message": "הודעה",
    "send": "שליחת הודעה",
    "privacy": "מדיניות פרטיות",
    "invalid": "נא להזין שם והודעה.",
    "sending": "שולח הודעה…",
    "rate": "נא להמתין דקה לפני שליחה נוספת.",
    "sent": "ההודעה נשלחה. תודה שפניתם אלינו!",
    "failed": "לא ניתן היה לשלוח את ההודעה. נסו שוב או השתמשו בקישור לדוא״ל שלמעלה.",
    "direct": "אפשרויות יצירת קשר"
  } : {
    "close": "Close contact form",
    "eyebrow": "Contact",
    "title": "Talk to Playframe",
    "emailLink": "Email",
    "name": "Your name",
    "email": "Email",
    "message": "Message",
    "send": "Send message",
    "privacy": "Privacy notice",
    "invalid": "Please enter your name and a message.",
    "sending": "Sending.",
    "rate": "Please wait a minute before sending again.",
    "sent": "Message sent. Thanks for getting in touch.",
    "failed": "Your message could not be sent. Try again or use the email link above.",
    "direct": "Direct contact"
  };

  const dialog = document.createElement("dialog");
  const title = location.pathname.replace(/index\.html$/, "").replace(/\/?$/, "/") === "/portfolio/" ? "Talk to Larion" : strings.title;
  dialog.id = "studio-contact-dialog";
  dialog.className = "studio-contact-dialog";
  dialog.setAttribute("aria-labelledby", "studio-contact-title");
  dialog.innerHTML = `
    <div class="studio-contact-panel">
      <button class="studio-contact-close" type="button" aria-label="${strings.close}" autofocus><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      <p class="studio-contact-eyebrow">${strings.eyebrow}</p>
      <h2 id="studio-contact-title">${title}<span>.</span></h2>
      <nav aria-label="${strings.direct}">
        <a dir="ltr" href="tel:+66922470654">+66 92 247 0654</a>
        <a href="https://www.linkedin.com/in/larion-siments-b5bb82238/" target="_blank" rel="noreferrer">LinkedIn ↗</a>
        <a href="mailto:larion@playframe.studio">${strings.emailLink}</a>
      </nav>
      <form method="post" action="/contact/send" aria-labelledby="studio-contact-title">
        <div class="studio-contact-fields">
          <label>${strings.name} <input name="name" autocomplete="name" maxlength="60" required></label>
          <label>${strings.email} <input name="email" type="email" autocomplete="email" maxlength="254" required></label>
        </div>
        <label>${strings.message} <textarea name="question" rows="4" maxlength="500" required></textarea></label>
        <div hidden><label>Website <input name="website" tabindex="-1" autocomplete="off"></label></div>
        <div class="studio-contact-actions">
          <button type="submit">${strings.send}</button>
          <a href="/privacy/">${strings.privacy}</a>
        </div>
        <p class="studio-contact-status" role="status"></p>
      </form>
    </div>`;
  document.body.append(dialog);

  dialog.querySelector<HTMLButtonElement>(".studio-contact-close")!.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
  document.addEventListener("click", event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element && event.target.closest("[data-studio-contact]");
    if (!link || typeof dialog.showModal !== "function") return;
    event.preventDefault();
    if (!dialog.open) dialog.showModal();
  });

  const form = dialog.querySelector<HTMLFormElement>("form")!;
  const button = form.querySelector<HTMLButtonElement>("button[type=submit]")!;
  const status = form.querySelector<HTMLElement>("[role=status]")!;
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (button.disabled) return;
    const fields = new FormData(form);
    const name = String(fields.get("name") ?? "").trim();
    const question = String(fields.get("question") ?? "").trim();
    if (!name || !question) {
      status.textContent = strings.invalid;
      form.querySelector<HTMLElement>(name ? "textarea" : "input[name=name]")?.focus();
      return;
    }
    button.disabled = true;
    status.textContent = strings.sending;
    try {
      const page = window.location.pathname.replace(/index\.html$/, "").replace(/\/?$/, "/");
      const response = await fetch("/contact/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ page, name, email: fields.get("email"), question, website: fields.get("website") }),
      });
      if (response.status === 429) {
        status.textContent = strings.rate;
        return;
      }
      if (response.status !== 202 || !(await response.json()).accepted) throw new Error();
      form.reset();
      status.textContent = strings.sent;
    } catch {
      status.textContent = strings.failed;
    } finally {
      button.disabled = false;
    }
  });
}
