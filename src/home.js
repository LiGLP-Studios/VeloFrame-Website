import { startBuilder } from './builder.js';

startBuilder(document.querySelector('[data-builder]'));

const canvas = document.querySelector('.story__ring'), save = document.querySelector('[data-save]'), note = document.querySelector('[data-saved]');
save.hidden = true;

// The text is readable right away, the ring follows in its own file.
import('./ring/index.js').then(({ startRing }) => {
  const ring = startRing(canvas, [...document.querySelectorAll('.scene')]);
  save.hidden = false;
  let timer;
  save.addEventListener('click', () => {
    ring.save();
    note.textContent = note.dataset.saved;
    clearTimeout(timer); timer = setTimeout(() => { note.textContent = ''; }, 5000);
  });
}).catch(error => console.warn('No 3D here, the page works without it.', error));

// The small models load shortly before they come into view.
const pieces = [...document.querySelectorAll('[data-piece]')];
const near = new IntersectionObserver(entries => {
  if (!entries.some(entry => entry.isIntersecting)) return;
  near.disconnect();
  import('./pieces/index.js').then(({ startPieces }) => startPieces(pieces)).catch(error => console.warn('No 3D here, the page works without it.', error));
}, { rootMargin: '900px' });
pieces.forEach(canvas => near.observe(canvas));
