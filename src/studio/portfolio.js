import './shared.css';
import './personal.css';
import { $, study, cinema, reduced, onProjectOpen } from './projects.js';
import './film.js';
import { mountStudioContact } from '../studio-contact.ts';
import '../studio-contact.css';
mountStudioContact();
onProjectOpen(stopPreview);
const hoverEntry = $('[data-project=hover]'),
  preview = $('.hover-preview');
let stopAt;
function stopPreview() {
  clearTimeout(stopAt);
  preview.hidden = true;
  preview.pause();
}
hoverEntry.addEventListener('pointerenter', (event) => {
  if (reduced.matches || event.pointerType !== 'mouse' || study.open || cinema.open) return;
  if (!preview.getAttribute('src')) preview.src = $('#hoverfilm').src;
  preview.muted = true;
  preview.currentTime = 0;
  preview
    .play()
    .then(() => {
      if (preview.paused) return;
      preview.hidden = false;
      stopAt = setTimeout(stopPreview, 4500);
    })
    .catch(stopPreview);
});
hoverEntry.addEventListener('pointerleave', stopPreview);
reduced.addEventListener('change', stopPreview);
