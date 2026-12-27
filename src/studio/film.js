import { $, all, study, cinema, openProject } from './projects.js';
import { medicalChapters, setupSubtitles, timestamp } from '../medical/chapters.js';

setupSubtitles($('#medicalfilm'));

const films = {
  flyfilm: { title: 'FlyboxVR  /  Project film', project: 'fly' },
  hoverfilm: { title: 'Hover the Edge  /  Gameplay', project: 'hover' },
  medicalfilm: { title: 'Playframe Medical  /  Ultrasound in VR', page: '/medical/' },
};
const cuts = {
  medicalfilm: medicalChapters(),
  flyfilm: [
    [0, 'Tunnel'],
    [1.96, 'Takeoff'],
    [5.5, 'Dive'],
    [6.96, 'Bank'],
  ],
  hoverfilm: [
    [0, 'Route'],
    [2.8, 'Turn'],
    [5.72, 'Boost'],
    [7.96, 'Desert'],
  ],
};
function chaptersFor(media) {
  const points = cuts[media.id],
    bar = $('.chapters');
  const buttons = points.map(([time, label]) => {
    const button = document.createElement('button');
    const stamp = document.createElement('span');
    stamp.textContent = timestamp(time);
    button.append(stamp, label);
    button.onclick = () => {
      media.currentTime = time;
      media.play().catch(() => {});
    };
    return button;
  });
  bar.replaceChildren(...buttons);
  media.ontimeupdate = () =>
    buttons.forEach((button, i) => {
      const start = points[i][0],
        end = points[i + 1]?.[0] ?? Infinity;
      if (media.currentTime >= start && media.currentTime < end) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
  media.ontimeupdate();
}
const endActions = $('#film-next');
all('[data-film]').forEach(
  (button) =>
    (button.onclick = () => {
      const media = $('#' + button.dataset.film);
      all('#cinema video').forEach((v) => (v.hidden = media !== v));
      const film = films[media.id];
      $('#film-title').textContent = film.title;
      endActions.hidden = true;
      media.onended = () => {
        endActions.hidden = false;
      };
      media.onplay = () => {
        endActions.hidden = true;
      };
      $('#film-case').textContent = film.page ? 'Explore the lesson' : study.open ? 'Back to project' : 'View project';
      $('#film-case').onclick = () => {
        cinema.close();
        if (film.page) location.assign(film.page);
        else if (!study.open) openProject(film.project);
      };
      $('.chapters').hidden = false;
      chaptersFor(media);
      cinema.showModal();
      // Give WebKit the newly visible video's dimensions before starting the
      // decoder. Waiting for a later frame would lose the user's play gesture.
      media.getBoundingClientRect();
      media.currentTime = 0;
      media.play().catch(() => {});
    }),
);
// Keep the store's official trailer available inline without connecting to
// a third party until the visitor explicitly asks to play the trailer.
const trailerLink = $('#trailer-link');
all('[data-trailer], #trailer').forEach((link) =>
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const id = new URL(link.href).searchParams.get('v');
    if (!id || !/^[a-zA-Z0-9_-]{11}$/.test(id)) return;
    event.preventDefault();
    const title = link.hasAttribute('data-trailer') ? 'A Cat Among Thieves' : $('#case-title').textContent;
    $('#film-title').textContent = title + ' / ' + link.textContent.trim();
    all('#cinema video').forEach((v) => (v.hidden = true));
    $('.chapters').hidden = true;
    endActions.hidden = true;
    const frame = document.createElement('iframe');
    frame.title = $('#film-title').textContent;
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&playsinline=1&rel=0';
    $('.screening').append(frame);
    trailerLink.href = link.href;
    trailerLink.hidden = false;
    cinema.showModal();
  }),
);
cinema.addEventListener('close', () => {
  all('#cinema video').forEach((v) => {
    v.pause();
    v.ontimeupdate = null;
  });
  $('#cinema iframe')?.remove();
  trailerLink.hidden = true;
});
$('#film-contact').onclick = () => {
  cinema.close();
  if (study.open) study.close();
};
