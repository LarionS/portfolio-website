// The home cinema and English lesson use the English film; the Hebrew lesson retains its original cuts.
export function medicalChapters(language = 'en') {
  const hebrew = language === 'he';
  return [
    [0, hebrew ? 'חדר הבדיקה' : 'The exam room', 'monitor'],
    [hebrew ? 18.6 : 20.9, hebrew ? 'בחירת המתמר' : 'Choose a probe', 'probe'],
    [hebrew ? 45.3 : 45.6, hebrew ? 'סריקה ומדידה' : 'Scan and measure', 'measure'],
    [hebrew ? 78 : 80.8, hebrew ? 'סיכום התרגול' : 'Review results', 'result'],
  ];
}

export function timestamp(seconds) {
  const rounded = Math.round(seconds);
  return Math.floor(rounded / 60) + ':' + String(rounded % 60).padStart(2, '0');
}

// Some inline players ignore the default attribute on a subtitles track.
// Only initialize it once so a viewer's later choice survives chapter jumps.
export function setupSubtitles(video) {
  const subtitles = video.querySelector('track[default]');
  if (subtitles) {
    video.addEventListener('play', () => { subtitles.track.mode = 'showing'; }, { once: true });
  }
}
