export function mountStudioContact() {
  if (document.getElementById("studio-contact-dialog")) return;

  const dialog = document.createElement("dialog");
  dialog.id = "studio-contact-dialog";
  dialog.className = "studio-contact-dialog";
  dialog.setAttribute("aria-labelledby", "studio-contact-title");
  dialog.innerHTML = `
    <div class="studio-contact-panel">
      <button class="studio-contact-close" type="button" aria-label="Close contact form" autofocus>×</button>
      <p class="studio-contact-eyebrow">Contact</p>
      <h2 id="studio-contact-title">Talk to Playframe<span>.</span></h2>
      <nav aria-label="Direct contact">
        <a href="tel:+66922470654">+66 92 247 0654</a>
        <a href="https://www.linkedin.com/in/larion-siments-b5bb82238/" target="_blank" rel="noreferrer">LinkedIn ↗</a>
        <a href="mailto:larion@playframe.studio">Email</a>
      </nav>
      <form method="post" action="/contact/send" aria-labelledby="studio-contact-title">
        <div class="studio-contact-fields">
          <label>Your name <input name="name" autocomplete="name" maxlength="60" required></label>
          <label>Email <input name="email" type="email" autocomplete="email" maxlength="254" required></label>
        </div>
        <label>Message <textarea name="question" rows="4" maxlength="500" required></textarea></label>
        <div hidden><label>Website <input name="website" tabindex="-1" autocomplete="off"></label></div>
        <div class="studio-contact-actions">
          <button type="submit">Send message</button>
          <a href="/privacy/">Privacy notice</a>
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
      status.textContent = "Please enter your name and a message.";
      form.querySelector<HTMLElement>(name ? "textarea" : "input[name=name]")?.focus();
      return;
    }
    button.disabled = true;
    status.textContent = "Sending…";
    try {
      const page = window.location.pathname.replace(/\/?$/, "/");
      const response = await fetch("/contact/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ page, name, email: fields.get("email"), question, website: fields.get("website") }),
      });
      if (response.status === 429) {
        status.textContent = "Please wait a minute before sending again.";
        return;
      }
      if (response.status !== 202 || !(await response.json()).accepted) throw new Error();
      form.reset();
      status.textContent = "Message sent. Thanks for getting in touch.";
    } catch {
      status.textContent = "Your message could not be sent. Try again or use the email link above.";
    } finally {
      button.disabled = false;
    }
  });
}
