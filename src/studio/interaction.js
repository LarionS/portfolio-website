import { createDeck, hubs } from './deck.js';
import { createMiso } from './miso.js';
import { makeDeckRenderer } from './renderer.js';
import { $, all, study, cinema, reduced } from './projects.js';
import { bindScanDrag } from '../medical/scan-drag.js';
// All project navigation uses ordinary page scroll. No wheel capturing or scroll snapping.
const theatre = $('.theatre'),
  work = $('#work'),
  worlds = all('.world'),
  choices = all('.cue');
const sceneIndex = Object.fromEntries(worlds.map((world, i) => [world.dataset.id, i]));
const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(n, b));
const easeOut = (x) => 1 - Math.pow(1 - x, 3);
const PI = Math.PI;
const paused = $('.pause-motion');
let motion = !reduced.matches,
  current = 0,
  targetScene = null,
  scrollTimer = 0,
  targetY = null,
  inWork = false;
let stageVisible = false,
  heroVisible = true,
  studioVisible = false;
const soundButton = $('.sound');
let audio = null,
  sound = false;
export function chime(note = 349, duration = 0.32, delay = 0, volume = 0.048) {
  if (!sound || !audio) return;
  const osc = audio.createOscillator(),
    amp = audio.createGain(),
    now = audio.currentTime + delay;
  osc.type = 'sine';
  osc.frequency.setValueAtTime(note * 0.985, now);
  osc.frequency.exponentialRampToValueAtTime(note, now + 0.04);
  amp.gain.setValueAtTime(0.00001, now);
  amp.gain.exponentialRampToValueAtTime(volume, now + 0.018);
  amp.gain.exponentialRampToValueAtTime(0.00001, now + duration);
  osc.connect(amp).connect(audio.destination);
  osc.start(now);
  osc.stop(now + duration + 0.05);
}
soundButton.onclick = () => {
  if (!window.AudioContext && !window.webkitAudioContext) return;
  audio ||= new (window.AudioContext || window.webkitAudioContext)();
  if (audio.state === 'suspended') audio.resume();
  sound = !sound;
  soundButton.setAttribute('aria-pressed', sound);
  soundButton.setAttribute('aria-label', sound ? 'Disable sound' : 'Enable sound');
  soundButton.title = sound ? 'Sound on' : 'Sound off';
  chime(392, 0.5);
  chime(587, 0.7, 0.09);
};
function icon(button, id) {
  button.querySelector('use').setAttribute('href', '#' + id);
}
function setMotion(on) {
  motion = on;
  paused.setAttribute('aria-label', on ? 'Pause motion' : 'Enable motion');
  paused.querySelector('span').textContent = paused.getAttribute('aria-label');
  paused.title = paused.getAttribute('aria-label');
  icon(paused, on ? 'pause' : 'play');
  document.documentElement.classList.toggle('still-mode', !on);
  if (!on) {
    finishReveal();
  }
  invalidate();
}
paused.onclick = () => setMotion(!motion);
reduced.addEventListener('change', () => setMotion(!reduced.matches));
all('img[data-copy]').forEach((e) => {
  const source = $('#' + e.dataset.copy);
  e.src = source.currentSrc || source.src;
});
// Keep one pair of scenes alive during a dissolve. An interrupt or the
// motion toggle must leave the selected project fully visible immediately.
const transitions = [];
function finishReveal() {
  for (const animation of transitions) {
    animation.onfinish = null;
    animation.cancel();
  }
  transitions.length = 0;
  for (const el of worlds) el.classList.remove('outgoing');
}
function revealProject(was, incoming, direction) {
  was.classList.add('outgoing');
  function play(el, frames, duration, delay = 0, easing = 'cubic-bezier(.22,.75,.23,1)') {
    const animation = el.animate(frames, { duration, delay, easing, fill: 'both' });
    transitions.push(animation);
    return animation;
  }
  // Fade the previous copy before the new title arrives, leaving the
  // pictures to overlap. The project strip and controls stay stationary.
  play(was.querySelector('.story'), [
    { opacity: 1 }, { opacity: 0, transform: 'translateY(-14px)' },
  ], 145);
  const controls = '.sonogram, .loot, #board, .streams, .demo-hint';
  was.querySelectorAll(controls).forEach(el => play(el, [{ opacity: 1 }, { opacity: 0 }], 120));
  incoming.querySelectorAll(controls).forEach(el => play(el, [{ opacity: 0 }, { opacity: 1 }], 250, 245));
  play(was.querySelector('.scene'), [
    { transform: 'none', opacity: 1 },
    { transform: `translateX(${-direction * 2}%) scale(1.05)`, opacity: 0 },
  ], 335, 0, 'ease-in-out');
  play(incoming, [{ opacity: 0 }, { opacity: 1 }], 430, 0, 'ease-in-out');
  play(incoming.querySelector('.scene'), [
    { transform: `translateX(${direction * 3}%) scale(1.085)` }, { transform: 'none' },
  ], 650).onfinish = finishReveal;
  incoming.querySelectorAll('.story > *').forEach((line, i) => {
    play(line, [{ opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'none' }], 350, 115 + i * 48);
  });
}
function activate(n, direction = Math.sign(n - current)) {
  if (n === current) return;
  finishReveal();
  const was = worlds[current];
  if (was.contains(document.activeElement)) theatre.focus({ preventScroll: true });
  current = n;
  const incoming = worlds[n];
  theatre.dataset.current = incoming.dataset.id;
  worlds.forEach((el, i) => {
    el.classList.toggle('active', i === n);
    el.inert = i !== n;
    choices[i].tabIndex = i === n ? 0 : -1;
    if (i === n) choices[i].setAttribute('aria-current', 'true');
    else choices[i].removeAttribute('aria-current');
  });
  if (motion && stageVisible && incoming.animate) revealProject(was, incoming, direction);
  $('.idx').textContent = '0' + (n + 1) + ' / 04';
  if (n === sceneIndex.connected) updateStreams();
  else cancelSync();
  chime([261.63, 329.63, 392, 493.88][n], 0.52);
  invalidate();
}
const offset = () => work.getBoundingClientRect().top + scrollY;
const stride = () => Math.max(0, (work.offsetHeight - theatre.offsetHeight) / 3.1);
let galleryProgress = 0;
function readScroll() {
  const intoWork = -work.getBoundingClientRect().top;
  const step = stride();
  galleryProgress = 1 + (intoWork - step * sceneIndex.cat) / innerHeight;
  if (!step) {
    inWork = intoWork > -innerHeight * 0.32 && intoWork < theatre.offsetHeight - innerHeight * 0.45;
    targetScene = null;
    return;
  }
  const ratio = intoWork / step;
  inWork = ratio >= -0.15 && ratio < 3.22;
  if (targetScene === null) activate(clamp(Math.floor(ratio + 0.48), 0, 3));
  if (targetScene !== null && Math.abs(scrollY - targetY) < 2) {
    targetScene = null;
    targetY = null;
  }
}
function gotoScene(n, behavior = motion ? 'smooth' : 'instant') {
  const direction = Math.sign(n - current);
  n = (n + 4) % 4;
  if (!stride()) {
    activate(n, direction);
    const top = theatre.getBoundingClientRect().top;
    if (top > 8 || top < -20) work.scrollIntoView({ behavior: 'instant', block: 'start' });
    return;
  }
  // When the gallery is already pinned, only the projects should move.
  // Sync the page offset now so an immediate drag can't interrupt a long
  // smooth scroll and select an intermediate project.
  if (Math.abs(theatre.getBoundingClientRect().top) < 2) behavior = 'instant';
  targetY = offset() + n * stride();
  targetScene = n;
  activate(n, direction);
  window.scrollTo({ top: targetY, behavior });
  clearTimeout(scrollTimer);
  scrollTimer = setTimeout(() => {
    targetScene = null;
    readScroll();
  }, 1550);
}
function manual() {
  targetScene = null;
  clearTimeout(scrollTimer);
}
window.addEventListener('wheel', manual, { passive: true });
window.addEventListener('touchstart', manual, { passive: true });
window.addEventListener('scroll', readScroll, { passive: true });
choices.forEach((b, i) => {
  b.onclick = (e) => {
    gotoScene(i);
    if (e.detail === 0) worlds[i].focus({ preventScroll: true });
  };
});
worlds.forEach((w, i) => w.setAttribute('tabindex', '-1'));

choices.forEach((b, i) => (b.tabIndex = i === current ? 0 : -1));
$('.prev').onclick = () => gotoScene(current - 1);
$('.next').onclick = () => gotoScene(current + 1);
window.addEventListener('keydown', (e) => {
  if (
    !inWork ||
    e.altKey ||
    e.metaKey ||
    e.ctrlKey ||
    study.open ||
    cinema.open ||
    e.target.closest('input,#board')
  )
    return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    gotoScene(current + (e.key === 'ArrowRight' ? 1 : -1));
    if (e.target.closest('.reel-track')) choices[current].focus({ preventScroll: true });
  }
});
let swipe = null;
theatre.addEventListener(
  'touchstart',
  (e) => {
    swipe = e.touches.length === 1 && !e.target.closest('input,.sonogram,#board,button,a') ? e.touches[0] : null;
  },
  { passive: true },
);
theatre.addEventListener(
  'touchend',
  (e) => {
    if (!swipe) return;
    const dx = e.changedTouches[0].clientX - swipe.clientX,
      dy = e.changedTouches[0].clientY - swipe.clientY;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.8) gotoScene(current + (dx > 0 ? -1 : 1));
    swipe = null;
  },
  { passive: true },
);
// Gem collection demo
const gems = all('.gem'),
  bag = all('.bag i'),
  message = $('#loot-message');
let found = 0;
gems.forEach(
  (gem, i) =>
    (gem.onclick = () => {
      if (gem.disabled) return;
      const rect = gem.getBoundingClientRect(),
        host = theatre.getBoundingClientRect();
      if (motion) confetti(rect.left + rect.width / 2 - host.left, rect.top + rect.height / 2 - host.top, i);
      gem.disabled = true;
      gem.classList.add('taken');
      bag[found].classList.add('yes');
      found++;
      chime([523, 659, 784][found - 1], 0.69);
      message.textContent = found === 3 ? 'Heist complete!' : found + ' of 3 gems collected';
      if (found === 3) {
        $('.reward').hidden = false;
        chime(1046.5, 0.83, 0.12);
        if (gem.matches(':focus-visible')) $('.reward').focus({ preventScroll: true });
      }
      invalidate();
    }),
);
$('.reward').onclick = () => {
  $('.reward').hidden = true;
  found = 0;
  message.textContent = 'Collect the three gems';
  bag.forEach((item) => item.classList.remove('yes'));
  gems.forEach((g) => {
    g.disabled = false;
    g.classList.remove('taken');
  });
  gems[0].focus({ preventScroll: true });
  invalidate();
};
// Bank the 3D deck with pointer, touch or keys.
const board = $('#board');
let bank = 0,
  turn = 0,
  grip = null,
  boardAngle = 0;
function changeBank(v) {
  bank = clamp(v, -45, 45);
  $('.tide').style.setProperty('--bank', bank / 45);
  board.setAttribute('aria-valuenow', Math.round(bank));
  $('.board-hint output').textContent = Math.round(bank) + '°';
  invalidate();
}
board.addEventListener('pointerdown', (e) => {
  grip = { x: e.clientX, start: bank };
  board.setPointerCapture(e.pointerId);
  chime(165, 0.22);
});
board.addEventListener('pointermove', (e) => {
  const r = board.getBoundingClientRect();
  if (grip) changeBank(grip.start + ((e.clientX - grip.x) / r.width) * 160);
  else if (e.pointerType === 'mouse') changeBank(((e.clientX - r.left) / r.width - 0.5) * 78);
});
board.onlostpointercapture = () => {
  grip = null;
};
board.onpointerleave = () => {
  if (!grip) changeBank(0);
};
board.onkeydown = (e) => {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
  e.preventDefault();
  changeBank(e.key === 'Home' ? -45 : e.key === 'End' ? 45 : bank + (e.key === 'ArrowRight' ? 5 : -5));
};
// Visualize a shared event. The dots belong to an illustrative image.
const nodes = [
    [70, 85],
    [148, 91],
    [204, 79],
    [318, 81],
    [486, 90],
    [551, 96],
  ],
  streams = $('.streams');
let syncStart = 0,
  syncCount = 0;
const tags = nodes.map(([x, y], i) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  s.innerHTML =
    '<path d="M 161 226 Q ' +
    (x * 0.73 + 49) +
    ' ' +
    (y - 44) +
    ' ' +
    x +
    ' ' +
    y +
    '" pathLength="1"/><circle cx="' +
    x +
    '" cy="' +
    y +
    '" r="7"/><circle cx="' +
    x +
    '" cy="' +
    y +
    '" r="2.3"/>';
  streams.append(s);
  return s;
});
function updateStreams() {
  tags.forEach((group, i) => {
    const path = group.firstChild;
    path.classList.toggle('sent', !!syncStart);
    path.style.strokeDashoffset = syncStart ? 1 - clamp((performance.now() - syncStart - i * 170) / 650) : 0;
    group.lastChild.classList.toggle('live', i < syncCount);
    group.children[1].style.fill = i < syncCount ? '#509affaa' : '#668bfc33';
  });
}
function cancelSync() {
  syncStart = 0;
  syncCount = 0;
  $('#sync-label').textContent = 'Instructor view';
  $('#sync').lastChild.textContent = 'Sync headsets';
  updateStreams();
}
$('#sync').onclick = () => {
  syncCount = 0;
  syncStart = performance.now() - (motion ? 0 : 1800);
  $('#sync-label').textContent = 'Connecting…';
  $('#sync').lastChild.textContent = 'Syncing…';
  chime(392);
  invalidate();
};
function tickNetwork() {
  if (!syncStart) return;
  const t = performance.now() - syncStart;
  const count = clamp(1 + Math.floor((t - 650) / 170), 0, 6);
  if (count !== syncCount) {
    $('#sync-label').textContent = count + ' / 6 headsets synced';
    syncCount = count;
    if (count === 6) $('#sync').lastChild.textContent = 'Replay sync';
    chime(294 + count * 49, 0.28, 0, 0.03);
  }
  updateStreams();
}
// The 6 x 6 sheet samples the lesson's own liver-to-kidney sweep.
const probe = $('#probe');
const sonogram = $('.sonogram');
function scan() {
  const frame = probe.valueAsNumber;
  const found = frame >= 25;
  if (found && !sonogram.classList.contains('found')) chime(659, 0.38);
  sonogram.classList.toggle('found', found);
  sonogram.style.setProperty('--position', (frame / probe.max) * 100 + '%');
  $('.scan-frames img').style.transform =
    'translate(' + (frame % 6) * (-100 / 6) + '%, ' + Math.floor(frame / 6) * (-100 / 6) + '%)';
  $('.scan-label').textContent = found ? 'Right kidney' : 'Liver';
  $('.probe-hint').textContent = found ? 'Kidney found' : 'Drag to scan';
  probe.setAttribute('aria-valuetext', Math.round(frame / probe.max * 100) + '% — ' +
    (found ? 'Right kidney in view' : 'Liver in view'));
}
probe.addEventListener('input', scan);
bindScanDrag(sonogram, probe, $('.probe-control'));
scan();
let timer;
$('#copy-email').onclick = async (e) => {
  const who = e.currentTarget;
  const emailLink = $('#contact .alternates a[href^="mailto:"]');
  try {
    await navigator.clipboard.writeText(emailLink.textContent.trim());
    who.textContent = 'Copied';
  } catch {
    const r = document.createRange();
    r.selectNodeContents(emailLink);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(r);
    who.textContent = document.execCommand('copy') ? 'Copied' : 'Email selected';
  }
  clearTimeout(timer);
  timer = setTimeout(() => (who.textContent = 'Copy email'), 2000);
};

// Canvas scene renderer. All meshes and particles are projected from model space.
// Keep the browser's existing compositor usable on machines with WebGL disabled.
const deck = createDeck();
const miso = createMiso($('#galleryArt'));
let boardGPU;
const stars = $('#stars'),
  atmos = $('#atmos'),
  identity = $('#identity');
const sin = Math.sin,
  cos = Math.cos,
  rand = Math.random;
const lights = ['74,255,182', '96,183,255', '255,79,119'];
let elapsed = 0,
  frame = 0,
  dirty = true,
  dx = 0,
  dy = 0,
  lookX = 0,
  lookY = 0,
  boost = 0,
  boardBoost = 0;
function sizeCanvas(c, cap = 1.8) {
  const w = c.clientWidth,
    h = c.clientHeight,
    d = Math.min(devicePixelRatio, cap, 2450 / Math.max(1, w));
  if (!w || !h) return;
  const W = Math.round(w * d),
    H = Math.round(h * d);
  if (c.width !== W || c.height !== H) {
    c.width = W;
    c.height = H;
  }
  const ctx = c.getContext('2d');
  ctx.setTransform(W / w, 0, 0, H / h, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return { ctx, w, h };
}
function glow(ctx, x, y, r, rgb, a) {
  let grad = ctx.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, 'rgba(' + rgb + ',' + a + ')');
  grad.addColorStop(0.42, 'rgba(' + rgb + ',' + a * 0.33 + ')');
  grad.addColorStop(1, 'rgba(' + rgb + ',0)');
  ctx.fillStyle = grad;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
const sky = Array.from({ length: 445 }, () => [rand(), rand(), rand(), rand() * 6]);
export function burstStars() {
  boost = motion ? 1 : 0;
  invalidate();
}
function renderStars(dt) {
  const data = sizeCanvas(stars, 1.35);
  if (!data) return;
  const { w, h, ctx } = data;
  const warp = boost + 0.85 * clamp(scrollY / h);
  boost *= Math.exp(-dt * 4.15);
  ctx.globalCompositeOperation = 'lighter';
  const centerX = w * (0.7 + lookX * 0.08),
    centerY = h * (0.44 + lookY * 0.08);
  for (const [px, py, k, p] of sky) {
    let depth = (k + elapsed * 0.016) % 1,
      twinkle = sin(elapsed * 0.72 + p);
    let a = depth * depth;
    let x = (px * w - centerX) * (0.81 + 0.47 * depth) + centerX + lookX * 33 * a;
    let y = (py * h - centerY) * (0.81 + 0.47 * depth) + centerY + lookY * 27 * a;
    if (x < 0 || x > w || y < 0 || y > h) continue;
    const shade = x < w * 0.43 && y > h * 0.19 && y < h * 0.78 ? 0.25 : y > h * 0.69 ? 0.33 : 1;
    let intensity = (0.23 + 0.42 * a + 0.19 * twinkle) * shade;
    const len = (warp * 0.093 + (motion ? 0.002 : 0)) * a;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (x - centerX) * len + 0.26, y + (y - centerY) * len + 0.25);
    ctx.lineCap = 'round';
    ctx.lineWidth = 0.68 + 1.14 * a;
    ctx.strokeStyle = 'rgba(181,212,255,' + intensity + ')';
    ctx.stroke();
    if (intensity > 0.55 && a > 0.6) glow(ctx, x, y, 5, '96,165,255', intensity * 0.45);
  }
  ctx.globalCompositeOperation = 'source-over';
}
const flecks = Array.from({ length: 110 }, () => [rand(), rand(), rand(), rand() * 6]);
let sparks = [];
function confetti(x, y, i) {
  for (let n = 0; n < 42; n++) {
    const a = rand() * PI * 2,
      v = 65 + rand() * 210;
    sparks.push({
      x,
      y,
      vx: cos(a) * v,
      vy: sin(a) * v - 60,
      age: 0,
      r: rand() * 2.5 + 0.65,
      color: lights[i],
    });
  }
}
function air(dt) {
  const data = sizeCanvas(atmos, 1.25);
  if (!data) return;
  const { ctx, w, h } = data;
  if (current === sceneIndex.hover) {
    const area = $('#board').getBoundingClientRect(),
      bounds = theatre.getBoundingClientRect();
    const x = area.left - bounds.left + area.width * (0.43 + bank * 0.003),
      y = area.top - bounds.top + area.height * 0.66;
    const speed = Math.abs(boardAngle) * 0.95;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.19 - boardAngle * 0.58);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 52; i++) {
      const k = i / 52,
        la = (k + elapsed * 0.58) % 1,
        off = sin(i * 1213) * 0.04;
      const u = (-la * 0.44 - 0.01) * area.width,
        v = (Math.sin(i * 2.3) * 0.035 + off * la + 0.19 * la * la) * area.height;
      ctx.strokeStyle = 'rgba(107,247,255,' + (1 - la) * (0.09 + speed * 0.49) + ')';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(u, v);
      ctx.lineTo(u + area.width * (0.008 + speed * 0.042), v - 4 * la);
      ctx.stroke();
    }
    ctx.restore();
  }
  for (const [px, py, k, p] of flecks) {
    if (current !== sceneIndex.cat && current !== sceneIndex.hover) break;
    const x = ((px + 0.035 + cos(p + elapsed * 0.23) * 0.03 + lookX * k * 0.02) % 1) * w;
    const y = (((py + 50 + (current === sceneIndex.cat ? -1 : 1) * elapsed * (0.018 + k * 0.032)) % 1) * 0.83 + 0.03) * h;
    if ((w <= 800 || h > w) && y > h * 0.5) continue;
    let intensity = (0.25 + 0.22 * sin(elapsed * 1.23 + p)) * k;
    if (current === sceneIndex.cat) {
      if (x < w * 0.25) continue;
      const rad = k * k * 3 + 0.25;
      ctx.fillStyle = 'rgba(255,212,141,' + intensity + ')';
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, 2 * PI);
      ctx.fill();
      if (k > 0.85) glow(ctx, x, y, rad * 3, '255,170,81', intensity * 0.36);
    } else {
      ctx.strokeStyle = 'rgba(200,248,255,' + intensity * 0.55 + ')';
      ctx.lineWidth = 1.2 * k;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - (8 + bank * 0.44) * k, y + 14 * k);
      ctx.stroke();
    }
  }
  if (current === sceneIndex.cat) {
    for (const s of sparks) {
      s.age += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 420 * dt;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, 2 * PI);
      ctx.fillStyle = 'rgba(' + s.color + ',' + clamp(1 - s.age / 0.84) + ')';
      ctx.fill();
      if (s.r > 2.6) glow(ctx, s.x, s.y, 12, s.color, clamp(1 - s.age / 0.8) * 0.52);
    }
    sparks = sparks.filter((s) => s.age < 0.85);
  } else sparks = [];
}
function project(a, b, c) {
  const ca = cos(a),
    sa = sin(a),
    cb = cos(b),
    sb = sin(b),
    cc = cos(c),
    sc = sin(c);
  return [
    cc * cb - sc * sa * sb,
    -sc * ca,
    cc * sb + sc * sa * cb,
    sc * cb + cc * sa * sb,
    cc * ca,
    sc * sb - cc * sa * cb,
    -ca * sb,
    sa,
    ca * cb,
  ];
}
// Three brilliant cuts with a table, crown, girdle and pavilion.
const cut = (() => {
  const v = [],
    f = [];
  for (const [r, y, phase] of [
    [0.56, 0.38, 0.5],
    [0.99, 0.07, 0],
    [1, -0.015, 0],
    [0.67, -0.31, 0.5],
  ]) {
    for (let i = 0; i < 9; i++) {
      const a = ((i + phase) / 9) * 2 * PI;
      v.push([r * cos(a), y, r * sin(a)]);
    }
  }
  v.push([0, -0.97, 0], [0, 0.38, 0]);
  for (let i = 0; i < 9; i++) {
    let j = (i + 1) % 9;
    f.push(
      [37, i, j],
      [i, i + 9, j + 9],
      [i, j + 9, j],
      [i + 9, i + 18, j + 9],
      [j + 9, i + 18, j + 18],
      [i + 18, i + 27, j + 18],
      [j + 18, i + 27, j + 27],
      [i + 27, 36, j + 27],
    );
  }
  return { v, f };
})();
function jewel(g, i) {
  if (g.disabled) return;
  const data = sizeCanvas(g.querySelector('canvas'), 2.5);
  if (!data) return;
  const { ctx, w, h } = data;
  const r = project(
    0.36 + 0.14 * cos(elapsed * 1.3 + i),
    elapsed * 0.61 + i,
    -0.26 + 0.55 * i - 0.23 * i * i + 0.17 * sin(elapsed + i),
  );
  const cx = w * 0.5,
    cy = h * (0.46 + 0.044 * sin(elapsed * 1.92 + 3 * i)),
    scale = w * 0.318;
  const pp = cut.v.map(([x, y, z]) => {
    const d = x * r[6] + y * r[7] + z * r[8];
    const m = (scale * 5) / (5 - d);
    return [cx + (x * r[0] + y * r[1] + z * r[2]) * m, cy - (x * r[3] + y * r[4] + z * r[5]) * m, d];
  });
  const baseColor = [156, 204, 347][i];
  glow(ctx, cx, cy, w * 0.51, lights[i], 0.64);
  const sorted = cut.f
    .map(([a, b, c], idx) => [pp[a], pp[b], pp[c], idx])
    .sort((l, r) => l[0][2] + l[1][2] + l[2][2] - r[0][2] - r[1][2] - r[2][2]);
  for (let [a, b, c, id] of sorted) {
    const reflection = sin(id * 5.981 + i + elapsed * 1.26);
    const L = clamp(53 + 26 * reflection + 14 * a[2] + (id % 7 === 1 ? 20 : 0), 19, 99);
    const hue = baseColor + 13 * reflection - 9 * b[2];
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.lineTo(c[0], c[1]);
    ctx.closePath();
    const ref = ctx.createLinearGradient(a[0], a[1], c[0], c[1]);
    ref.addColorStop(0, 'hsl(' + hue + ' 97% ' + L + '%)');
    ref.addColorStop(1, 'hsl(' + (hue - 9) + ' 98% ' + L * 0.62 + '%)');
    ctx.fillStyle = ref;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.38)';
    ctx.lineWidth = 0.52;
    ctx.stroke();
  }
  const [x, y] = pp[11],
    ray = (0.62 + 0.31 * cos(elapsed * 2 + i)) * w * 0.18;
  glow(ctx, x, y, ray * 1.3, '255,255,255', 0.94);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  for (let n = 0; n < 8; n++) {
    const r = n % 2 ? 0.085 * ray : ray,
      a = (n * PI) / 4 + 0.21;
    ctx.lineTo(x + cos(a) * r, y + sin(a) * r);
  }
  ctx.fill();
}
// Small sorted triangle renderer for the actual mesh. Positions are in metres.
const vertices = new Float32Array(deck.pos.length),
  normals = new Float32Array(deck.norm.length);
const tris = [];
for (let n = 0; n < deck.faces.length; n += 3)
  tris.push({
    a: deck.faces[n] * 3,
    b: deck.faces[n + 1] * 3,
    c: deck.faces[n + 2] * 3,
    m: deck.mat[deck.faces[n]],
    z: 0,
  });
const painted = [];
function drawBoard(dt) {
  const data = sizeCanvas(board.querySelector('canvas'), 1.7);
  if (!data) return;
  const { ctx, w, h } = data;
  boardAngle += ((bank * PI) / 180 - boardAngle) * (motion ? 1 - Math.exp(-dt * 11) : 1);
  const shift = motion ? 0.06 * sin(elapsed * 0.9) : 0;
  const rot = project(
    -0.477 + shift + boardAngle * 0.78,
    1.18 + boardAngle * 0.31 + shift,
    0.19 + boardAngle * 0.59,
  );
  const scl = Math.min(w * 0.377, h * 0.54),
    x0 = w * 0.483 + bank * 0.0007 * w,
    y0 = h * (0.516 + 0.025 * cos(elapsed * 1.5));
  glow(ctx, x0, y0 + 0.105 * h, scl * 0.93, '57,233,255', 0.23);
  if (boardGPU === undefined) {
    try {
      boardGPU = makeDeckRenderer(deck);
    } catch {
      boardGPU = null;
    }
  }
  if (!boardGPU || !boardGPU(ctx, w, h, rot, scl, x0, y0)) drawDeckFallback(ctx, rot, scl, x0, y0);

  // The two emitters stay attached to the model across rolls. Foreshortening
  // attenuates their bloom as each lens passes behind the deck.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const z of hubs) {
    const y = -0.05,
      d = y * rot[7] + z * rot[8],
      f = (scl * 4.2) / (4.2 - d);
    const x = x0 + f * (y * rot[1] + z * rot[2]),
      v = y0 - f * (y * rot[4] + z * rot[5]);
    const weight = clamp(-rot[7] * 2.8 - 0.15);
    if (!weight) continue;
    glow(ctx, x, v, 0.315 * f, '0,200,255', 0.72 * weight);
    glow(ctx, x, v, 0.165 * f, '57,249,255', 0.66 * weight);
    ctx.save();
    ctx.translate(x, v);
    ctx.rotate(-0.34 - boardAngle * 0.57);
    ctx.scale(1, 0.032);
    glow(ctx, 0, 0, f * 0.72, '81,245,255', 0.82 * weight);
    ctx.restore();
  }
  ctx.restore();
}
function drawDeckFallback(ctx, rot, scl, x0, y0) {
  for (let i = 0; i < deck.pos.length; i += 3) {
    const x = deck.pos[i],
      y = deck.pos[i + 1],
      z = deck.pos[i + 2],
      nx = deck.norm[i],
      ny = deck.norm[i + 1],
      nz = deck.norm[i + 2];
    let d = x * rot[6] + y * rot[7] + z * rot[8];
    let sf = scl * (4.2 / (4.2 - d));
    vertices[i] = x0 + sf * (x * rot[0] + y * rot[1] + z * rot[2]);
    vertices[i + 1] = y0 - sf * (x * rot[3] + y * rot[4] + z * rot[5]);
    vertices[i + 2] = d;
    for (let k = 0; k < 3; k++) normals[i + k] = nx * rot[3 * k] + ny * rot[3 * k + 1] + nz * rot[3 * k + 2];
  }
  painted.length = 0;
  for (const t of tris) {
    const { a, b, c } = t,
      v = vertices;
    if ((v[b] - v[a]) * (v[c + 1] - v[a + 1]) > (v[c] - v[a]) * (v[b + 1] - v[a + 1])) continue;
    t.z = v[a + 2] + v[b + 2] + v[c + 2];
    painted.push(t);
  }
  painted.sort((l, r) => l.z - r.z);

  ctx.lineJoin = 'round';
  ctx.lineWidth = 0.7;
  for (const { a, b, c, m } of painted) {
    const v = vertices,
      n = normals;
    const nx = (n[a] + n[b] + n[c]) / 3,
      ny = (n[a + 1] + n[b + 1] + n[c + 1]) / 3,
      nz = (n[a + 2] + n[b + 2] + n[c + 2]) / 3;
    let diff = Math.max(0, nx * 0.41 + ny * 0.78 + nz * 0.43);
    let spec = Math.pow(Math.max(0, nx * 0.32 + ny * 0.54 + nz * 0.771), 21);
    let rim = Math.pow(1 - clamp(nz), 2.4);
    const lum =
      [63, 34, 36, 112, 175, 198, 79][m] * (0.22 + diff * 0.85) + rim * 73 + spec * (m === 2 ? 22 : 160);
    const glint = clamp(0.32 + ny + 0.18 * nx);
    const rgb =
      m === 4
        ? '#9cffff'
        : m === 5
          ? '#81fcff'
          : m === 6
            ? '#098599'
            : 'rgb(' +
              Math.floor(lum * (0.63 + 0.4 * glint)) +
              ',' +
              Math.floor(lum * 1.13 + rim * 12) +
              ',' +
              Math.floor(lum * 1.27 + rim * 22) +
              ')';
    ctx.fillStyle = rgb;
    ctx.strokeStyle = rgb;
    ctx.beginPath();
    ctx.moveTo(v[a], v[a + 1]);
    ctx.lineTo(v[b], v[b + 1]);
    ctx.lineTo(v[c], v[c + 1]);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}
// Studio sculpture. The mark's two contours are sampled directly from our logo path.
const count = 5200,
  modelTargets = [[], [], [], []],
  phase = Array.from({ length: count }, () => rand() * 2 * PI);
const logoShape = new Path2D($('#brand path').getAttribute('d'));
const sampler = document.createElement('canvas').getContext('2d');
for (let i = 0; i < count; i++) {
  let x, y;
  do {
    x = rand() * 100;
    y = rand() * 110;
  } while (!sampler.isPointInPath(logoShape, x, y));
  modelTargets[0].push((x - 50) / 55, (55 - y) / 55, (rand() - 0.5) * 0.35);
  const j = Math.floor(rand() * deck.mat.length) * 3;
  modelTargets[1].push(
    -deck.pos[j + 2] * 0.96,
    deck.pos[j + 1] + deck.pos[j] * 0.51 - 0.35 * deck.pos[j + 2],
    deck.pos[j],
  );
  const t = rand() * 2 * PI,
    a = rand() * PI;
  const round = (n) => Math.sign(n) * Math.pow(Math.abs(n), 0.62);
  const asBand = i % 5 === 0;
  if (asBand) modelTargets[2].push(0.86 * cos(t), 0.14 + rand() * 0.14, -0.6 * sin(t * 0.5));
  else
    modelTargets[2].push(
      round(cos(t)) * round(sin(a)),
      round(cos(a)) * 0.46 + 0.036 * sin(t * 2),
      0.28 * round(sin(t)) * round(sin(a)) + 0.13 - 0.25 * cos(t) ** 2,
    );
  const u = rand() * 2 * PI,
    rad = Math.sqrt(rand()) * 0.92;
  modelTargets[3].push(
    rad * sin(u) ** 3,
    (rad * (13 * cos(u) - 5 * cos(2 * u) - 2 * cos(3 * u) - cos(4 * u) + 2)) / 17,
    (rand() - 0.5) * 0.4,
  );
}
const positions = modelTargets[0].slice();
let shape = 0,
  spin = -0.29,
  sculptDrag = null,
  desiredSpin = -0.29;
const caption = ['Playframe', 'Hoverboard', 'VR headset', 'Heartbeat'];
function morph(n) {
  shape = n;
  $('#sculpt-change span').textContent = caption[n];
  $('#sculpt-change small').textContent = '0' + (n + 1) + ' / 04';
  identity.setAttribute('aria-label', 'Points of light forming ' + caption[n]);
  desiredSpin += 2 * PI;
  chime([294, 392, 494, 587][n], 0.45);
  invalidate();
}
$('#sculpt-change').onclick = () => morph((shape + 1) % 4);
identity.onpointerdown = (e) => {
  sculptDrag = { x: e.clientX, angle: desiredSpin };
  identity.setPointerCapture(e.pointerId);
};
identity.onpointermove = (e) => {
  if (sculptDrag) {
    desiredSpin = sculptDrag.angle + ((e.clientX - sculptDrag.x) / identity.clientWidth) * 6.28;
    invalidate();
  }
};
identity.onpointerup = (e) => {
  if (sculptDrag && Math.abs(sculptDrag.x - e.clientX) < 5) morph((shape + 1) % 4);
  sculptDrag = null;
};
identity.onlostpointercapture = () => {
  sculptDrag = null;
};
all('details').forEach((d, i) =>
  d.addEventListener('toggle', () => {
    if (d.open) {
      all('details').forEach((o) => {
        if (o !== d) o.open = false;
      });
      morph(i + 1);
    } else if (!document.querySelector('details[open]')) morph(0);
  }),
);
function drawSculpt(dt) {
  const data = sizeCanvas(identity, 1.6);
  if (!data) return;
  const { ctx, w, h } = data;
  const radius = Math.min(w, h) * 0.31;
  spin += (desiredSpin - spin) * (motion ? 1 - Math.exp(-dt * 5.5) : 1);
  const r = project(
    -0.14 + lookY * 0.21 + 0.09 * cos(elapsed * 0.52),
    spin + 0.32 * lookX + 0.26 * sin(elapsed * 0.53),
    0.06 * sin(elapsed * 0.46),
  );
  const active = modelTargets[shape];
  const mix = motion ? 1 - Math.exp(-dt * 4) : 1;
  glow(ctx, w / 2, h * 0.47, radius * 1.27, '42,60,251', 0.18);
  ctx.globalCompositeOperation = 'lighter';
  const colors = ['#1a30b9', '#2644cb', '#3958dc', '#5578ff', '#7bafff', '#b3d9ff'];
  for (let i = 0; i < count; i++) {
    const j = i * 3;
    for (let k = j; k < j + 3; k++) positions[k] += (active[k] - positions[k]) * mix;
    let u = positions[j],
      v = positions[j + 1],
      q = positions[j + 2];
    const outlier = i % 22 === 0;
    if (outlier) {
      const path = phase[i] + elapsed * 0.15;
      u = 1.25 * cos(path);
      q = 1.27 * sin(path);
      v += 0.29 * sin(elapsed + phase[i]);
    } else {
      q += 0.032 * sin(elapsed * 1.25 + u * 4 + v * 6);
    }
    let depth = r[6] * u + r[7] * v + r[8] * q;
    const perspective = (radius * 3.7) / (3.7 - depth);
    const x = w * 0.5 + (r[0] * u + r[1] * v + r[2] * q) * perspective;
    const y = h * 0.46 - (r[3] * u + r[4] * v + r[5] * q) * perspective;
    const intensity = clamp(
      0.41 + depth * 0.62 + 0.25 * sin(elapsed * 1.7 + phase[i]) + 0.14 * cos(elapsed * 1.4 + v * 6),
    );
    const sz = clamp(radius / 105, 1.1, 3) * (0.45 + intensity * 0.87);
    ctx.fillStyle = colors[Math.floor(intensity * 5)];
    ctx.globalAlpha = outlier ? 0.54 : 0.92;
    ctx.fillRect(x, y, sz, sz);
    if (i % 28 === 0 && intensity > 0.48) glow(ctx, x, y, sz * 4, '68,95,255', 0.38);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}
function invalidate() {
  dirty = true;
  if (!frame && !document.hidden) frame = requestAnimationFrame(render);
}
let lastTime = 0,
  lastTilt = 0;
function render(now) {
  frame = 0;
  if (document.hidden || study.open || cinema.open) return;
  // Follow scroll at display refresh rate, independently of the slower particle loop.
  if (stageVisible && current === sceneIndex.cat && motion) {
    miso(galleryProgress, Math.min(0.055, (now - lastTilt) / 1000));
    lastTilt = now;
  }
  const dt = Math.min(0.055, (now - lastTime) / 1000 || 0.016);
  if (!dirty && now - lastTime < 25) {
    frame = requestAnimationFrame(render);
    return;
  }
  lastTime = now;
  dirty = false;
  if (motion) {
    elapsed += dt;
    lookX += (dx - lookX) * (1 - Math.exp(-dt * 4));
    lookY += (dy - lookY) * (1 - Math.exp(-dt * 4));
  }
  if (heroVisible) renderStars(dt);
  if (stageVisible) {
    air(dt);
    if (current === sceneIndex.cat) gems.forEach(jewel);
    if (current === sceneIndex.hover) drawBoard(dt);
    if (current === sceneIndex.connected) tickNetwork();
  }
  if (studioVisible) drawSculpt(dt);
  if (
    !frame &&
    ((motion && (heroVisible || (stageVisible && (current === sceneIndex.cat || current === sceneIndex.hover)) || studioVisible)) ||
      (stageVisible && current === sceneIndex.connected && syncStart > 0 && syncCount < 6))
  )
    frame = requestAnimationFrame(render);
}
const watch = new IntersectionObserver((entries) => {
  for (const item of entries) {
    if (item.target === theatre) stageVisible = item.isIntersecting;
    else if (item.target === identity) studioVisible = item.isIntersecting;
    else heroVisible = item.isIntersecting;
  }
  invalidate();
});
for (const el of [theatre, identity, $('.hero')]) watch.observe(el);
window.addEventListener(
  'pointermove',
  (e) => {
    if (e.pointerType === 'touch') return;
    dx = (e.clientX / innerWidth) * 2 - 1;
    dy = (e.clientY / innerHeight) * 2 - 1;
  },
  { passive: true },
);
window.addEventListener('resize', () => {
  readScroll();
  invalidate();
});
document.addEventListener('visibilitychange', invalidate);
all('dialog').forEach((dialog) => dialog.addEventListener('close', invalidate));
setMotion(motion);
readScroll();
invalidate();

// Share a specific scene without adding browser history as visitors scroll.
function followProjectLink(event) {
  const project = {
    '#work': 'medical',
    '#medical': 'medical',
    '#clinical-simulation': 'medical',
    '#a-cat-among-thieves': 'cat',
    '#hover-the-edge': 'hover',
    '#connected-training': 'connected',
  }[location.hash];
  if (!project) return;
  // Both gallery entry links have real anchors. Leave their native smooth
  // scroll in progress, including on short screens with manual navigation.
  if (event && (location.hash === '#work' || location.hash === '#medical')) {
    if (!stride()) activate(sceneIndex[project]);
    return;
  }
  gotoScene(sceneIndex[project], 'instant');
}
// A second visit to the same hash does not fire hashchange. Short screens
// have no scroll stride, so the link must also select the project directly.
all('a[href="#medical"], a[href="#work"]').forEach((link) => link.addEventListener('click', (event) => {
  if (location.hash === link.hash) followProjectLink(event);
}));
window.addEventListener('hashchange', followProjectLink);
followProjectLink();
