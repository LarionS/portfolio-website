import { medicalChapters, setupSubtitles, timestamp } from './chapters.js';
import { bindScanDrag } from './scan-drag.js';
import { mountStudioContact } from '../studio-contact.ts';
import '../studio-contact.css';

mountStudioContact();

const lang = document.documentElement.lang;
const video = document.querySelector('#lesson');
const cover = document.querySelector('.cover');
const chapters = document.querySelector('.chapters');
const points = medicalChapters(lang);

function playFrom(time) {
  cover.hidden = true;
  video.controls = true;
  video.currentTime = time;
  video.play().catch(() => {
    // The native controls remain available if the browser blocks playback.
    document.querySelector('.fallback').hidden = false;
  });
}

setupSubtitles(video);
video.controls = false;
cover.hidden = false;
cover.addEventListener('click', () => {
  playFrom(0);
  video.focus({ preventScroll: true });
});
video.addEventListener('playing', () => {
  document.querySelector('.fallback').hidden = true;
});
video.addEventListener('error', () => {
  document.querySelector('.fallback').hidden = false;
});

const buttons = points.map(([time, title, still]) => {
  const button = document.createElement('button');
  const image = document.createElement('img');
  image.src = '/assets/medical/' + still + '.webp';
  image.alt = '';
  const stamp = document.createElement('span');
  stamp.dir = 'ltr';
  stamp.textContent = timestamp(time);
  button.append(image, stamp, title);
  button.addEventListener('click', () => {
    playFrom(time);
    const bounds = video.getBoundingClientRect();
    if (bounds.top < 0 || bounds.bottom > innerHeight) {
      video.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  });
  return button;
});
chapters.replaceChildren(...buttons);
chapters.hidden = false;

function markChapter() {
  const index = points.findLastIndex(([start]) => video.currentTime >= start);
  buttons.forEach((button, i) => {
    if (i === index) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  });
}
video.addEventListener('timeupdate', markChapter);
markChapter();

// The two views come from the same frame. Scrub the 5×5 sheet without
// fetching or seeking the full film on every pointer movement.
const slider = document.querySelector('#position');
const sheet = document.querySelector('.sweep img');
const label = document.querySelector('output');
const landmarks = lang === 'he'
  ? ['כבד', 'בין האיברים', 'כליה ימנית']
  : ['Liver', 'Between views', 'Right kidney'];
function scrub() {
  const frame = slider.valueAsNumber;
  const view = landmarks[frame < 5 ? 0 : frame < 15 ? 1 : 2];
  sheet.style.transform = `translate(${-(frame % 5) * 20}%, ${-Math.floor(frame / 5) * 20}%)`;
  slider.style.setProperty('--position', (frame / 24) * 100 + '%');
  slider.setAttribute('aria-valuetext', `${Math.round(frame / 24 * 100)}% · ${view}`);
  label.textContent = view;
}
slider.addEventListener('input', scrub);
bindScanDrag(document.querySelector('.sweep'), slider);
scrub();
