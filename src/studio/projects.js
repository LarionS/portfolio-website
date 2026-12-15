const $ = (s) => document.querySelector(s);
const all = (s) => [...document.querySelectorAll(s)];
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const menu = $('.mobile');
function setMenu(show) {
  menu.setAttribute('aria-expanded', show);
  menu.setAttribute('aria-label', show ? 'Close menu' : 'Open menu');
  $('#mobile-nav').hidden = !show;
}
menu.onclick = () => setMenu($('#mobile-nav').hidden);
document.addEventListener('click', (e) => {
  if (!menu.contains(e.target)) setMenu(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('#mobile-nav').hidden) {
    setMenu(false);
    menu.focus();
  }
});
$('.header').addEventListener('focusout', (e) => {
  if (!$('.header').contains(e.relatedTarget)) setMenu(false);
});
matchMedia('(max-width:800px)').addEventListener('change', () => setMenu(false));
const reveal = new IntersectionObserver(
  (entries) => {
    entries.forEach(({ isIntersecting, target }) => {
      if (isIntersecting) {
        target.classList.remove('waiting');
        reveal.unobserve(target);
      }
    });
  },
  { rootMargin: '0px 0px 5% 0px' },
);
all('.reveal').forEach((el) => {
  if (el.getBoundingClientRect().top > innerHeight) {
    el.classList.add('waiting');
    reveal.observe(el);
  }
});
let beforeProject = () => {};
export function onProjectOpen(callback) {
  beforeProject = callback;
}
const personal = document.body.classList.contains('personal');
const cases = {
  fly: {
    name: 'FlyboxVR',
    kind: 'Location-based VR',
    story:
      'Air holds you up in a real wind tunnel. Shift your weight and the world inside your headset banks with you. We built the link between the flyer’s posture and the virtual flight.',
    note: 'Drag the divider to compare two moments from the project film.',
  },
  cat: {
    name: 'A Cat Among Thieves',
    kind: 'Meta Quest / Hand tracking',
    story:
      'Miso used to be your partner in a stage act. We turned those old tricks into the controls for a heist. Hold up a palm and Miso waits. Point and pinch to make him ring a bell and distract the guard.',
    note: 'You take the doors and keycards. Miso takes the ledges. Give him a scratch for helping.',
    link: ['View on Meta Quest', 'https://www.meta.com/experiences/a-cat-among-thieves/1285750727964569/'],
    trailer: 'https://www.youtube.com/watch?v=SBJc8ye6Zk4',
  },
  connected: {
    name: 'Connected training',
    kind: 'Multiplayer / Unreal Engine',
    story:
      'An instructor changes a scenario from a tablet. Up to six people in headsets see it unfold together. We connected the shared Unreal session to the instructor controls, haptic feedback and wearable sensors.',
    note: 'The image is a visualization. The client’s environment and interface are private.',
  },
  hover: {
    name: 'Hover the Edge',
    kind: 'Steam / VR game',
    story:
      'How do you read a course while leaning into a turn? A line of coins traces the route over the water. A blue checkpoint gives you a target as the rocks give way to sand.',
    note: 'Watch the turn three seconds into the gameplay clip. The horizon tilts as the rider banks.',
    link: ['View on Steam', 'https://store.steampowered.com/app/1822130/Hover_The_Edge/'],
    trailer: 'https://www.youtube.com/watch?v=yD0MdJfYck0',
  },
  clinical: {
    name: 'Clinical simulation',
    kind: 'Healthcare / Instructor tools',
    story:
      'An instructor can change a virtual patient’s condition while a trainee is in the room. We built the scenario controls and interactions so the team can rehearse, replay a decision and discuss what they might do differently.',
    note: 'The image is a visualization. The client’s environment and interface are private.',
  },
};
const study = $('#case'),
  cinema = $('#cinema');
const slider = $('#comparison input');
function compare() {
  $('#comparison').style.setProperty('--split', slider.value + '%');
  $('.legends span:first-child').hidden = slider.value < 24;
  $('.legends span:last-child').hidden = slider.value > 78;
  slider.setAttribute('aria-valuetext', slider.value + '% wind tunnel, ' + (100 - slider.value) + '% headset');
}
slider.oninput = compare;
$('#left-view').src = $('#flight').src;
function openProject(id) {
  beforeProject();
  const data = cases[id];
  $('#kind').textContent = data.kind;
  $('#case-title').textContent = data.name;
  $('#case-story').textContent = personal ? data.story.replace(/\bWe /g, 'I ') : data.story;
  $('#case-note').textContent = data.note;
  $('#comparison').hidden = id !== 'fly';
  $('#case-photo').hidden = id === 'fly';
  if (id === 'fly') {
    slider.value = 50;
    compare();
  } else {
    const img = $('#' + id);
    $('#case-photo').src = img.currentSrc || img.src;
    $('#case-photo').alt = img.alt;
  }
  $('#pet').hidden = id !== 'cat';
  $('#response').textContent = '';
  $('.play-case').hidden = id !== 'hover';
  $('.case-info button[data-film]').hidden = id !== 'fly';
  $('#ext').hidden = !data.link;
  if (data.link) {
    $('#ext').textContent = data.link[0];
    $('#ext').href = data.link[1];
    $('#ext').append($('#trailer svg').cloneNode(true));
  }
  $('#trailer').hidden = !data.trailer;
  if (data.trailer) {
    $('#trailer').href = data.trailer;
    $('#trailer').firstChild.textContent = id === 'hover' ? 'Full gameplay ' : 'Trailer ';
  }
  $('#discuss').className = id === 'connected' || id === 'clinical' ? 'button primary' : 'text-action';
  study.showModal();
  study.scrollTop = 0;
}
all('[data-project]').forEach((button) => (button.onclick = () => openProject(button.dataset.project)));
$('#discuss').onclick = () => study.close();
let petTimer = 0,
  pets = 0;
$('#pet').onclick = () => {
  $('#response').textContent = ['Mrrp!', 'Prrrrrr…', 'One more?'][pets++ % 3];
  clearTimeout(petTimer);
  petTimer = setTimeout(() => ($('#response').textContent = ''), 2200);
  if (reduced.matches) return;
  for (let n = 0; n < 4; n++) {
    const heart = document.createElement('span');
    heart.className = 'heart';
    heart.textContent = '♥';
    heart.setAttribute('aria-hidden', 'true');
    heart.style.cssText =
      'top:' + (31 + (n % 2) * 8) + '%;left:' + (62 + n * 4) + '%;animation-delay:' + n * 0.1 + 's';
    heart.onanimationend = () => heart.remove();
    $('#case-media').append(heart);
  }
};
all('dialog').forEach((d) => {
  d.querySelector('.close').onclick = () => d.close();
  d.onclick = (e) => {
    if (e.target === d) d.close();
  };
});

export { $, all, cinema, study, reduced, openProject };
