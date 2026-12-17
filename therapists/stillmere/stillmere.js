import { dismiss } from "/src/therapists/motion.ts";
const tour = document.querySelector(".tour");
const stopButtons = [...tour.querySelectorAll("[data-stop]")];
const panels = [...tour.querySelectorAll("[data-panel]")];
const nextStop = tour.querySelector("[data-next-stop]");

function selectStop(id) {
  tour.dataset.active = id;
  for (const button of stopButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.stop === id));
  }
  for (const panel of panels) panel.hidden = panel.dataset.panel !== id;
  nextStop.textContent = id === panels.at(-1).dataset.panel
    ? nextStop.dataset.restartLabel
    : nextStop.dataset.nextLabel;
}

function followRoomLink() {
  if (location.hash === "#armchair") selectStop("conversation");
  else if (location.hash === "#visit") selectStop("arriving");
}
selectStop(tour.dataset.active);
followRoomLink();
window.addEventListener("hashchange", followRoomLink);
for (const button of stopButtons) {
  button.addEventListener("click", () => selectStop(button.dataset.stop));
}
nextStop.addEventListener("click", () => {
  const current = panels.findIndex((panel) => panel.dataset.panel === tour.dataset.active);
  selectStop(panels[(current + 1) % panels.length].dataset.panel);
});
for (const controls of tour.querySelectorAll(".room-stops, .stop-list, [data-next-stop]")) {
  controls.hidden = false;
}

// The linear guide and room controls share the same localized text.
const transcript = document.querySelector("[data-transcript]");
for (const panel of panels) {
  transcript.append(panel.querySelector("h3").cloneNode(true), panel.querySelector("p").cloneNode(true));
}
transcript.parentElement.hidden = false;

const call = document.querySelector("dialog");
const intro = call.querySelector("[data-call-intro]");
const agenda = call.querySelector("[data-call-agenda]");
const showAgenda = call.querySelector("[data-show-agenda]");

for (const button of document.querySelectorAll("[data-open-call]")) {
  button.addEventListener("click", () => {
    intro.hidden = false;
    agenda.hidden = true;
    showAgenda.hidden = false;
    button.focus({ preventScroll: true });
    call.showModal();
  });
  button.hidden = false;
}
showAgenda.addEventListener("click", () => {
  intro.hidden = true;
  agenda.hidden = false;
  showAgenda.hidden = true;
  agenda.focus();
});
call.querySelector("[data-close-call]").addEventListener("click", () => dismiss(call));
