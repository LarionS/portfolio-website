// The home cinema and both versions of the lesson follow the same film cuts.
export function medicalChapters(language = 'en') {
  const hebrew = language === 'he';
  return [
    [0, hebrew ? 'חדר הבדיקה' : 'The exam room', 'monitor'],
    [18.6, hebrew ? 'בחירת המתמר' : 'Choose a probe', 'probe'],
    [45.3, hebrew ? 'סריקה ומדידה' : 'Scan and measure', 'measure'],
    [78, hebrew ? 'סיכום התרגול' : 'Review results', 'result'],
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
