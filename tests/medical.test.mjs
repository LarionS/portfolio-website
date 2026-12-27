import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { medicalChapters, timestamp } from '../src/medical/chapters.js';

const movie = '/assets/medical/showcase.mp4';
const read = (path) => readFileSync(path, 'utf8');

test('FlyboxVR leads into the medical scan, followed by Cat Heist in both gallery and navigation', () => {
  const home = read('index.html');
  const projects = [...home.matchAll(/<article class="world(?: active)?" data-id="([^"]+)"/g)].map(m => m[1]);
  const cues = [...home.matchAll(/aria-controls="world-([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(projects, ['medical', 'cat', 'hover', 'connected']);
  assert.deepEqual(cues, projects);
  assert.match(home, /FlyboxVR[\s\S]+class="world active" data-id="medical"[\s\S]+id="probe" type="range"/);
  assert.doesNotMatch(home, /Clinical simulation|id="timeline"|medical-feature/i);
});

test('both languages use the same film cuts, thumbnails and minute boundaries', () => {
  const english = medicalChapters('en');
  const hebrew = medicalChapters('he');
  assert.deepEqual(english.map(([time]) => timestamp(time)), ['0:00', '0:19', '0:45', '1:18']);
  assert.equal(hebrew.length, english.length);
  english.forEach(([time, label, image], i) => {
    assert.equal(hebrew[i][0], time);
    assert.equal(hebrew[i][2], image);
    assert.notEqual(hebrew[i][1], label);
    assert.ok(existsSync(`public/assets/medical/${image}.webp`));
  });
});

test('the web film fits the deployment limit and supports progressive playback', () => {
  const path = join('public', movie);
  assert.ok(statSync(path).size < 25 * 1024 ** 2);
  const bytes = readFileSync(path);
  assert.equal(bytes.toString('ascii', 4, 8), 'ftyp');
  assert.ok(bytes.indexOf('moov') > 0 && bytes.indexOf('moov') < bytes.indexOf('mdat'));
  const cues = read('public/assets/medical/english.vtt');
  assert.match(cues, /^WEBVTT/);
  assert.match(cues, /00:01:47\.800 --> 00:01:49\.400/);
});

test('the home feature links both published paths and each page can play the same local video',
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
      assert.ok(html.includes(`preload="none" poster="/assets/medical/room.webp" src="${movie}"`));
      assert.match(html, /mailto:larion@playframe\.studio\?subject=/);
      assert.equal(/<track [^>]* default>/.test(html), lang === 'en');
      for (const [, file] of html.matchAll(/(?:src|href|poster)="(\/[^"#?]+)/g)) {
        assert.ok(existsSync(join('dist', file)), file);
      }
    }
  });
