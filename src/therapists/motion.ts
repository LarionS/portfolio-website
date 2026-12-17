import "./motion.css";

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const ease = "cubic-bezier(.22,.72,.22,1)";
let frame = 0;

function interrupt() {
  cancelAnimationFrame(frame);
  frame = 0;
}

// Animate explicit jumps only. Native scrolling, restoration and modified clicks stay native.
for (const event of ["wheel", "touchstart", "pointerdown", "keydown", "popstate", "pagehide"]) {
  window.addEventListener(event, interrupt, { passive: true });
}

function jump(link: HTMLAnchorElement, event: MouseEvent) {
  const destination = document.getElementById(link.hash.slice(1));
  if (!destination || link.target || link.hasAttribute("download")) return;
  event.preventDefault();
  interrupt();

  const oldURL = location.href;
  if (link.href !== oldURL) {
    history.pushState(null, "", link.href);
  }
  // The tour and couples guide can change size when the selected stop changes.
  window.dispatchEvent(new HashChangeEvent("hashchange", { oldURL, newURL: link.href }));
  if (!destination.hasAttribute("tabindex")) destination.tabIndex = -1;
  destination.focus({ preventScroll: true });

  const start = scrollY;
  const gap = parseFloat(getComputedStyle(destination).scrollMarginTop) || 0;
  const end = () => {
    if (destination.id === "top") return 0;
    const top = destination.getBoundingClientRect().top + scrollY - gap;
    return Math.max(0, Math.min(top, document.documentElement.scrollHeight - innerHeight));
  };
  const distance = Math.abs(end() - start);
  const duration = Math.min(710, 270 + Math.sqrt(distance) * 6);
  const began = performance.now();
  function tick(now: number) {
    const t = reduced.matches || distance < 8 ? 1 : Math.max(0, Math.min((now - began) / duration, 1));
    const progress = t < .5 ? 4 * t ** 3 : 1 - 4 * (1 - t) ** 3;
    window.scrollTo({ top: start + (end() - start) * progress, behavior: "instant" });
    frame = t === 1 ? 0 : requestAnimationFrame(tick);
  }
  tick(began);
}

type Fold = { opening: boolean; group: string; size: Animation; fade: Animation };
const folds = new Map<HTMLDetailsElement, Fold>();

function finishFold(item: HTMLDetailsElement) {
  const fold = folds.get(item);
  if (!fold) return;
  item.open = fold.opening;
  if (fold.group) item.setAttribute("name", fold.group);
  fold.size.cancel();
  fold.fade.cancel();
  delete item.dataset.folding;
  folds.delete(item);
}

// Leave the native summary keyboard and expanded semantics intact. An outgoing group
// member leaves its exclusion group only while its answer is animating closed.
function fold(item: HTMLDetailsElement, opening: boolean) {
  const previous = folds.get(item);
  const group = previous?.group || item.getAttribute("name") || "";
  const answer = item.querySelector<HTMLElement>(":scope > :not(summary)");
  if (!answer) return;

  if (opening && group) {
    for (const other of document.querySelectorAll<HTMLDetailsElement>("details[open][name]")) {
      if (other !== item && other.getAttribute("name") === group) fold(other, false);
    }
  }
  const from = item.getBoundingClientRect().height;
  const opacity = item.open ? Number(getComputedStyle(answer).opacity) : 0;
  previous?.size.cancel();
  previous?.fade.cancel();
  if (group && !opening) item.removeAttribute("name");
  if (group && opening) item.setAttribute("name", group);

  item.dataset.folding = opening ? "open" : "close";
  item.open = opening;
  const to = item.getBoundingClientRect().height;
  item.open = true;
  const duration = Math.min(360, 145 + Math.sqrt(Math.abs(to - from)) * 11);
  const size = item.animate([{ height: from + "px" }, { height: to + "px" }], {
    duration, easing: ease, fill: "both",
  });
  const fade = answer.animate([{ opacity }, { opacity: opening ? 1 : 0 }], {
    duration: duration * (opening ? 1 : .75), easing: "ease-out", fill: "both",
  });
  folds.set(item, { opening, group, size, fade });
  size.onfinish = () => { if (folds.get(item)?.size === size) finishFold(item); };
}

function settle() {
  for (const item of folds.keys()) finishFold(item);
}
window.addEventListener("resize", settle);
reduced.addEventListener("change", settle);
document.addEventListener("close", event => {
  if (event.target instanceof HTMLDialogElement) {
    for (const item of folds.keys()) if (event.target.contains(item)) finishFold(item);
  }
}, true);

document.addEventListener("click", event => {
  if (!(event.target instanceof Element) || event.defaultPrevented || event.button !== 0 ||
      event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  const link = event.target.closest<HTMLAnchorElement>('a[href^="#"]');
  if (link) {
    jump(link, event);
    return;
  }
  const item = event.target.closest("summary")?.parentElement;
  if (!(item instanceof HTMLDetailsElement) || reduced.matches || !item.animate) return;
  event.preventDefault();
  fold(item, !(folds.get(item)?.opening ?? item.open));
});

// Give the editorial accents a small entrance once, without hiding any reading material.
function enhanceAccents() {
  if (reduced.matches || !("IntersectionObserver" in window)) return;
  const accents = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      accents.unobserve(target);
      target.classList.add("in-view");
    }
  }, { threshold: .12 });
  document.querySelectorAll(".stage picture, .letter-body blockquote, .voices, .field-note blockquote, .fl-report figure, .studio-edit blockquote")
    .forEach(element => accents.observe(element));
}
if (document.readyState === "complete") enhanceAccents();
else window.addEventListener("load", enhanceAccents, { once: true });

// Engines without the top-layer overlay transition remove a closed dialog immediately.
// Finish its short exit first, then let close() restore focus once.
export function dismiss(dialog: HTMLDialogElement | null) {
  if (!dialog?.open || dialog.hasAttribute("data-closing")) return;
  if (reduced.matches || CSS.supports("overlay", "auto")) {
    dialog.close();
    return;
  }
  dialog.setAttribute("data-closing", "");
  const exit = dialog.getAnimations().filter(animation =>
    animation instanceof CSSTransition && animation.transitionProperty === "opacity");
  void Promise.allSettled(exit.map(animation => animation.finished)).then(() => {
    dialog.close();
    dialog.removeAttribute("data-closing");
  });
}

document.addEventListener("cancel", event => {
  if (event.target instanceof HTMLDialogElement && !reduced.matches && !CSS.supports("overlay", "auto")) {
    event.preventDefault();
    dismiss(event.target);
  }
}, true);
