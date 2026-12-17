import { dismiss } from "/src/therapists/motion.ts";
const pathLinks = [...document.querySelectorAll(".path-link")];
const defaultPath = "first-visit-guide";

function showPath(path) {
  for (const link of pathLinks) {
    const selected = link.hash === `#${path}`;
    document.getElementById(link.hash.slice(1)).hidden = !selected;

    if (selected) {
      link.setAttribute("aria-current", "true");
    } else {
      link.removeAttribute("aria-current");
    }
  }
}

function syncPathWithHash() {
  const hash = window.location.hash;

  if (!hash || hash === "#top") {
    showPath(defaultPath);
  } else if (pathLinks.some((link) => link.hash === hash)) {
    showPath(hash.slice(1));
  }
}

showPath(defaultPath);
syncPathWithHash();
window.addEventListener("hashchange", syncPathWithHash);

// Reveal the destination before the browser follows its in-page link.
const pathHashes = new Set(pathLinks.map((link) => link.hash));
for (const link of document.querySelectorAll("a[href^='#']")) {
  if (!pathHashes.has(link.hash)) continue;

  link.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    showPath(link.hash.slice(1));
  });
}

const consultation = document.getElementById("consultation");
for (const button of document.querySelectorAll("[data-consultation]")) {
  button.addEventListener("click", () => {
    button.focus({ preventScroll: true });
    consultation.showModal();
  });
}
consultation.querySelector("[data-close-consultation]").addEventListener("click", () => dismiss(consultation));

const copyButton = document.getElementById("copy-guide");
const copyStatus = document.getElementById("copy-status");
const copyFallback = document.getElementById("copy-fallback");
const guideField = document.getElementById("guide-url");

copyButton.addEventListener("click", async () => {
  const guideUrl = new URL("#first-visit-guide", window.location.href);
  guideUrl.search = "";
  copyStatus.textContent = "";

  try {
    await navigator.clipboard.writeText(guideUrl.href);
    copyFallback.hidden = true;
    copyStatus.textContent = copyButton.dataset.copied;
  } catch {
    guideField.value = guideUrl.href;
    copyFallback.hidden = false;
    copyStatus.textContent = copyButton.dataset.copyFallback;
    guideField.focus({ preventScroll: true });
    guideField.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    guideField.select();
  }
});
