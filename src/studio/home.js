import './shared.css';
import './home.css';
import { $, all, onProjectOpen } from './projects.js';
import './film.js';
import { burstStars, chime } from './interaction.js';
import { mountAnalytics } from '../analytics.ts';
import '../analytics.css';
import { mountStudioContact } from '../studio-contact.ts';
import '../studio-contact.css';

mountAnalytics();
mountStudioContact();
onProjectOpen(() => chime(520));
const views = all('[data-view]');
function showView(button) {
  chime(330 + views.indexOf(button) * 110);
  burstStars();
  views.forEach((el, i) => {
    const chosen = el === button;
    el.setAttribute('aria-pressed', chosen);
    const layer = all('.hero-shot')[i];
    layer.classList.toggle('visible', chosen);
    layer.setAttribute('aria-hidden', !chosen);
  });
}
views.forEach((button, i) => {
  const source = $('#' + button.dataset.view);
  button.querySelector('img').src = source.currentSrc || source.src;
  button.onclick = () => showView(button);
  button.onkeydown = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const next = views[(i + (e.key === 'ArrowLeft' ? -1 : 1) + views.length) % views.length];
      showView(next);
      next.focus();
    }
  };
});

// The screenshots are the actual app interfaces. Only the surrounding frame moves.
const apps = $('.apps');
const appTabs = all('.app-tabs button');
const selectApp = (index, focus = false) => {
  appTabs.forEach((button, i) => {
    button.setAttribute('aria-selected', String(i === index));
    button.tabIndex = i === index ? 0 : -1;
    document.getElementById(button.getAttribute('aria-controls')).hidden = i !== index;
  });
  if (focus) appTabs[index].focus({ preventScroll: true });
};
appTabs.forEach((tab, i) => {
  tab.onclick = () => selectApp(i);
  tab.onkeydown = (e) => {
    const n = appTabs.length;
    const index = { ArrowLeft: (i + n - 1) % n, ArrowRight: (i + 1) % n, Home: 0, End: n - 1 }[e.key];
    if (index !== undefined) {
      e.preventDefault();
      selectApp(index, true);
    }
  };
});
apps.onpointermove = (e) => {
  if (e.pointerType !== 'mouse') return;
  const rect = apps.getBoundingClientRect();
  apps.style.setProperty('--tilt', ((e.clientX - rect.left) / rect.width - 0.5) * 23 + 'deg');
};
apps.onpointerleave = () => apps.style.removeProperty('--tilt');
