import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { medicalChapters, timestamp } from '../src/medical/chapters.js';
import { bindScanDrag } from '../src/medical/scan-drag.js';

const movie = '/assets/medical/showcase-english.mp4';
const hebrewMovie = '/assets/medical/showcase.mp4';
const read = (path) => readFileSync(path, 'utf8');

function scanFixture(dir = 'ltr') {
  const capture = [];
  const surface = Object.assign(new EventTarget(), {
    getBoundingClientRect: () => ({ left: 20, width: 200 }),
    setPointerCapture: id => capture.push(id),
  });
  const input = Object.assign(new EventTarget(), {
    valueAsNumber: 8, max: '35', closest: () => ({ dir }),
  });
  Object.defineProperty(input, 'value', { get: () => String(input.valueAsNumber) });
  const frames = [];
  input.addEventListener('input', () => frames.push(input.valueAsNumber));
  bindScanDrag(surface, input);
  const touch = (type, x, y = 0, id = 1) => surface.dispatchEvent(Object.assign(new Event(type), {
    pointerId: id, isPrimary: id === 1, pointerType: 'touch', button: 0, clientX: x, clientY: y,
  }));
  return { touch, frames, capture };
}

test('the scan updates during a drag, clamps outside the picture and respects reading direction', () => {
  for (const dir of ['ltr', 'rtl']) {
    const { touch, frames, capture } = scanFixture(dir);
    touch('pointerdown', 60);
    touch('pointermove', 100, 4);
    touch('pointermove', 160, 9);
    touch('pointermove', 255, 12);
    assert.deepEqual(capture, [1]);
    assert.deepEqual(frames, dir === 'ltr' ? [14, 25, 35] : [21, 11, 0]);
    touch('pointerup', -5);
    assert.equal(frames.at(-1), dir === 'ltr' ? 0 : 35);
  }
});

test('a vertical scroll or cancelled pointer leaves the scan ready for the next touch', () => {
  const { touch, frames } = scanFixture();
  touch('pointerdown', 100);
  touch('pointermove', 108, 42);
  touch('pointercancel', 108, 42);
  touch('pointermove', 205);
  assert.deepEqual(frames, []);
  touch('pointerdown', 65);
  touch('pointermove', 215, 0, 2);
  touch('lostpointercapture', 65);
  touch('pointerdown', 220);
  touch('pointerup', 220);
  assert.deepEqual(frames, [35]);
});

test('FlyboxVR leads into the medical scan, followed by Cat Heist in both gallery and navigation', () => {
  const home = read('index.html');
  const projects = [...home.matchAll(/<article class="world(?: active)?" data-id="([^"]+)"/g)].map(m => m[1]);
  const cues = [...home.matchAll(/aria-controls="world-([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(projects, ['medical', 'cat', 'hover', 'connected']);
  assert.deepEqual(cues, projects);
  assert.match(home, /FlyboxVR[\s\S]+class="world active" data-id="medical"[\s\S]+id="probe" type="range"/);
  assert.doesNotMatch(home, /Clinical simulation|id="timeline"|medical-feature/i);
});

test('both language versions use their own film cuts and shared thumbnails', () => {
  const english = medicalChapters('en');
  const hebrew = medicalChapters('he');
  assert.deepEqual(english.map(([time]) => timestamp(time)), ['0:00', '0:21', '0:46', '1:21']);
  assert.deepEqual(hebrew.map(([time]) => timestamp(time)), ['0:00', '0:19', '0:45', '1:18']);
  assert.equal(hebrew.length, english.length);
  english.forEach(([time, label, image], i) => {
    assert.equal(hebrew[i][2], image);
    assert.notEqual(hebrew[i][1], label);
    assert.ok(existsSync(`public/assets/medical/${image}.webp`));
  });
});

test('the web film fits the deployment limit and supports progressive playback', () => {
  for (const film of [movie, hebrewMovie]) {
    const path = join('public', film);
    assert.ok(statSync(path).size < 25 * 1024 ** 2);
    const bytes = readFileSync(path);
    assert.equal(bytes.toString('ascii', 4, 8), 'ftyp');
    assert.ok(bytes.indexOf('moov') > 0 && bytes.indexOf('moov') < bytes.indexOf('mdat'));
  }
  const englishCues = read('public/assets/medical/showcase-english.vtt');
  assert.match(englishCues, /^WEBVTT/);
  assert.match(englishCues, /00:01:45\.500 --> 00:01:49\.980/);
  const cues = read('public/assets/medical/english.vtt');
  assert.match(cues, /^WEBVTT/);
  assert.match(cues, /00:01:47\.800 --> 00:01:49\.400/);
});

test('the home feature and English lesson use the English video; the Hebrew lesson retains the original',
  { skip: !existsSync('dist/index.html') }, () => {
    const home = read('dist/index.html');
    const sitemap = read('dist/sitemap.xml');
    assert.match(home, /href="#medical"/);
    assert.match(home, /data-film="medicalfilm"/);
    assert.ok(home.includes(`src="${movie}"`));
    for (const [lang, dir, path] of [['en', 'ltr', '/medical/'], ['he', 'rtl', '/medical/he/']]) {
      assert.ok(home.includes(`href="${path}"`));
      const html = read(join('dist', path, 'index.html'));
      assert.ok(html.includes(`<html lang="${lang}" dir="${dir}">`));
      assert.ok(html.includes(`rel="canonical" href="https://playframe.studio${path}"`));
      assert.ok(sitemap.includes(`https://playframe.studio${path}</loc>`));
      assert.ok(html.includes(`preload="none" poster="/assets/medical/room.webp" src="${lang === 'he' ? hebrewMovie : movie}"`));
      assert.match(html, /data-studio-contact aria-haspopup="dialog" href="mailto:larion@playframe\.studio\?subject=/);
      assert.doesNotMatch(html, /<track [^>]* default>/);
      assert.ok(html.includes(lang === 'he' ? '/assets/medical/english.vtt' : '/assets/medical/showcase-english.vtt'));
      for (const [, file] of html.matchAll(/(?:src|href|poster)="(\/[^"#?]+)/g)) {
        assert.ok(existsSync(join('dist', file)), file);
      }
    }
  });
