const contents = document.querySelector('.contents');
const links = new Map([...contents.querySelectorAll('a')].map(link => [link.hash.slice(1), link]));
const narrow = matchMedia('(max-width: 56rem)');

// Folded on phones, always open beside the text.
const fold = () => { contents.open = !narrow.matches; };
narrow.addEventListener('change', fold); fold();
contents.addEventListener('click', event => { if (narrow.matches && event.target.closest('a')) contents.open = false; });

// Mark the section that is being read: the last one that started above the upper third.
const sections = [...document.querySelectorAll('main > section')];
let current;
function mark() {
  const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
  const here = end ? sections.at(-1) : sections.findLast(section => section.getBoundingClientRect().top < innerHeight / 3) ?? sections[0];
  if (here === current) return;
  links.get(current?.id)?.classList.remove('is-here');
  links.get(here.id)?.classList.add('is-here');
  current = here;
}
addEventListener('scroll', mark, { passive: true }); mark();
