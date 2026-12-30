const LONGEST = { performance: 60, long: 300 };
const SCREEN = { x: 0, y: 0, width: 1920, height: 1080 };

/** Turns the form into the arguments of `buffer-start`. Defaults of the engine are left out where that keeps the line short. */
function args(form) {
  const field = form.elements, result = { mode: field.mode.value, seconds: Number(field.seconds.value), fps: 60 };
  if (field.resolution.value !== 'native') result.resolution = field.resolution.value;
  result.screen = SCREEN;
  const audio = {}, system = field.system.value;
  if (system !== 'all-except-host') audio.system = system === 'process' ? { process: 1234 } : system;
  if (field.microphone.checked) { audio.microphone = 'default'; audio.tracks = 'separate'; }
  if (Object.keys(audio).length) result.audio = audio;
  if (!field.cursor.checked) result.cursor = false;
  return result;
}

function duration(seconds, language) {
  const format = (value, unit) => new Intl.NumberFormat(language, { style: 'unit', unit, unitDisplay: 'long' }).format(value);
  const minutes = Math.floor(seconds / 60), rest = seconds % 60;
  return [minutes && format(minutes, 'minute'), rest && format(rest, 'second')].filter(Boolean).join(' ');
}

export function startBuilder(form) {
  const line = document.querySelector('[data-line]'), copy = document.querySelector('[data-copy]'), label = copy.textContent;
  function update() {
    const range = form.elements.seconds;
    range.max = LONGEST[form.elements.mode.value];
    form.elements.duration.value = duration(Number(range.value), document.documentElement.lang);
    line.textContent = JSON.stringify({ id: 1, cmd: 'buffer-start', args: args(form) });
  }
  form.addEventListener('input', update);
  form.addEventListener('submit', event => event.preventDefault());
  update();

  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(line.textContent); copy.textContent = copy.dataset.copy; }
    catch { getSelection().selectAllChildren(line); return; }
    setTimeout(() => { copy.textContent = label; }, 1800);
  });
}
